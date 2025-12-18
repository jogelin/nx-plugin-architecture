// SyncGeneratorResult type for nx sync integration
interface SyncGeneratorResult {
  outOfSyncMessage?: string;
}

// Minimal PackageJson type for dependency management
interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

import type { Tree } from '@nx/devkit';
import { globAsync, readJson, writeJson } from '@nx/devkit';

const WORKSPACE_YAML_PATH = 'pnpm-workspace.yaml';
const DEP_TYPES = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
] as const;

/**
 * Sync generator that maintains pnpm workspace catalog consistency.
 *
 * - Collects all dependencies from package.json files
 * - Builds a catalog in pnpm-workspace.yaml
 * - Updates packages to use `catalog:` for external deps
 * - Updates packages to use `workspace:*` for internal deps
 */
export async function syncPnpmCatalogGenerator(
  tree: Tree,
): Promise<SyncGeneratorResult | undefined> {
  // Get all package.json files
  const packageJsonFiles = await globAsync(tree, [
    'package.json',
    '**/package.json',
  ]);

  if (packageJsonFiles.length === 0) {
    return; // No packages
  }

  // Read all package.json files once
  const packages = readAllPackages(tree, packageJsonFiles);

  // Get workspace packages (internal dependencies)
  const workspacePackages = new Set(
    packages.map(({ json }) => json.name).filter(Boolean) as string[],
  );

  // Get current catalog
  const currentCatalog = getCurrentCatalog(tree);

  // Build expected catalog from all packages
  const expectedCatalog = buildCatalog(
    packages,
    workspacePackages,
    currentCatalog,
  );

  // Check if already in sync
  const catalogInSync = catalogsAreEqual(currentCatalog, expectedCatalog);
  const packagesUpdated = updatePackages(
    tree,
    packages,
    workspacePackages,
    expectedCatalog,
  );
  const rootUpdated = updateRootWithMissingDeps(
    tree,
    packages[0],
    expectedCatalog,
  );

  if (catalogInSync && !packagesUpdated && !rootUpdated) {
    return; // Already in sync
  }

  // Write catalog if changed
  if (!catalogInSync) {
    writeCatalog(tree, expectedCatalog);
  }

  return {
    outOfSyncMessage: 'pnpm catalog out of sync',
  };
}

interface PackageInfo {
  path: string;
  json: PackageJson;
}

/**
 * Reads all package.json files once and returns them with their paths
 */
function readAllPackages(tree: Tree, paths: string[]): PackageInfo[] {
  // Ensure root package.json is first
  const rootPath = 'package.json';
  const sortedPaths = paths.includes(rootPath)
    ? [rootPath, ...paths.filter((p) => p !== rootPath)]
    : paths;

  return sortedPaths
    .filter((path) => tree.exists(path))
    .map((path) => ({
      path,
      json: readJson<PackageJson>(tree, path),
    }));
}

/**
 * Builds catalog from all packages (root takes precedence for version conflicts)
 */
function buildCatalog(
  packages: PackageInfo[],
  workspacePackages: Set<string>,
  currentCatalog: Map<string, string>,
): Map<string, string> {
  const catalog = new Map<string, string>();

  for (const { json } of packages) {
    for (const depType of DEP_TYPES) {
      const deps = json[depType];
      if (!deps) continue;

      for (const [pkg, version] of Object.entries(deps)) {
        // Skip workspace packages, workspace: versions, or already cataloged
        if (
          !version ||
          workspacePackages.has(pkg) ||
          version.startsWith('workspace:') ||
          catalog.has(pkg)
        ) {
          continue;
        }

        // For catalog: references, get actual version from current catalog
        if (version === 'catalog:') {
          const actualVersion = currentCatalog.get(pkg);
          if (actualVersion) {
            catalog.set(pkg, actualVersion);
          }
        } else {
          catalog.set(pkg, version);
        }
      }
    }
  }

  return catalog;
}

function getCurrentCatalog(tree: Tree): Map<string, string> {
  if (!tree.exists(WORKSPACE_YAML_PATH)) {
    return new Map();
  }

  const content = tree.read(WORKSPACE_YAML_PATH, 'utf-8');
  if (!content) {
    return new Map();
  }

  const config = parseYaml(content);
  const catalogObj = (config.catalog || {}) as Record<string, string>;

  return new Map(Object.entries(catalogObj));
}

function catalogsAreEqual(
  catalog1: Map<string, string>,
  catalog2: Map<string, string>,
): boolean {
  if (catalog1.size !== catalog2.size) {
    return false;
  }

  for (const [pkg, version] of catalog1) {
    if (catalog2.get(pkg) !== version) {
      return false;
    }
  }

  return true;
}

function writeCatalog(tree: Tree, catalog: Map<string, string>): void {
  const content = tree.read(WORKSPACE_YAML_PATH, 'utf-8');
  const config = content ? parseYaml(content) : { packages: [] };

  // Convert to object sorted alphabetically
  config.catalog = Object.fromEntries(
    [...catalog.entries()].sort(([a], [b]) => a.localeCompare(b)),
  );

  tree.write(WORKSPACE_YAML_PATH, stringifyYaml(config));
}

/**
 * Updates all packages to use workspace:* for internal deps and catalog: for external deps
 */
function updatePackages(
  tree: Tree,
  packages: PackageInfo[],
  workspacePackages: Set<string>,
  catalog: Map<string, string>,
): boolean {
  let anyUpdated = false;

  for (const { path, json } of packages) {
    let changed = false;

    for (const depType of DEP_TYPES) {
      const deps = json[depType];
      if (!deps) continue;

      for (const [pkg, version] of Object.entries(deps)) {
        if (!version) continue;

        // Workspace packages should use workspace:*
        if (workspacePackages.has(pkg) && version !== 'workspace:*') {
          deps[pkg] = 'workspace:*';
          changed = true;
        }
        // Catalog packages should use catalog:
        else if (catalog.has(pkg) && version !== 'catalog:') {
          deps[pkg] = 'catalog:';
          changed = true;
        }
      }
    }

    if (changed) {
      writeJson(tree, path, json);
      anyUpdated = true;
    }
  }

  return anyUpdated;
}

/**
 * Adds catalog dependencies not in root package.json to devDependencies
 */
function updateRootWithMissingDeps(
  tree: Tree,
  root: PackageInfo | undefined,
  catalog: Map<string, string>,
): boolean {
  if (!root || root.path !== 'package.json') {
    return false;
  }

  // Collect all dependencies in root
  const rootDeps = new Set<string>();
  for (const depType of DEP_TYPES) {
    const deps = root.json[depType];
    if (deps) {
      for (const pkg of Object.keys(deps)) {
        rootDeps.add(pkg);
      }
    }
  }

  // Find catalog packages missing from root
  const missingInRoot = [...catalog.keys()].filter((pkg) => !rootDeps.has(pkg));

  if (missingInRoot.length === 0) {
    return false;
  }

  // Add missing packages to devDependencies
  root.json.devDependencies ??= {};
  for (const pkg of missingInRoot) {
    root.json.devDependencies[pkg] = 'catalog:';
  }

  writeJson(tree, root.path, root.json);
  return true;
}

export default syncPnpmCatalogGenerator;
