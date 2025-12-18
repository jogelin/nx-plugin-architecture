import type { CreateNodesContextV2 } from '@nx/devkit';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * Options for project validation.
 */
export interface ProjectValidationOptions {
  /**
   * Whether to skip the root project (package.json at workspace root).
   * @default true
   */
  skipRoot?: boolean;

  /**
   * Required files that must exist in the project directory.
   * @default ['package.json']
   */
  requiredFiles?: string[];
}

const DEFAULT_OPTIONS: Required<ProjectValidationOptions> = {
  skipRoot: true,
  requiredFiles: ['package.json'],
};

/**
 * Checks if a config file should be treated as a project.
 * Used to filter config files before processing.
 *
 * @param projectRoot - The project root directory (relative to workspace)
 * @param context - The Nx create nodes context
 * @param options - Validation options
 * @returns true if the config file represents a valid project
 */
export function isValidProject(
  projectRoot: string,
  context: CreateNodesContextV2,
  options: ProjectValidationOptions = {},
): boolean {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Skip root if configured
  if (opts.skipRoot && (!projectRoot || projectRoot === '.')) {
    return false;
  }

  // Check required files exist
  const absoluteRoot = join(context.workspaceRoot, projectRoot);
  let siblingFiles: string[];

  try {
    siblingFiles = readdirSync(absoluteRoot);
  } catch {
    // Directory doesn't exist or not readable
    return false;
  }

  for (const requiredFile of opts.requiredFiles) {
    if (!siblingFiles.includes(requiredFile)) {
      return false;
    }
  }

  return true;
}

/**
 * Filters config files to only include valid projects.
 *
 * @param configFiles - Array of config file paths
 * @param context - The Nx create nodes context
 * @param options - Validation options
 * @returns Filtered array of valid config files
 */
export function filterValidProjects(
  configFiles: readonly string[],
  context: CreateNodesContextV2,
  options: ProjectValidationOptions = {},
): string[] {
  return configFiles.filter((configFile) => {
    const projectRoot = dirname(configFile);
    return isValidProject(projectRoot, context, options);
  });
}

/**
 * Extracts project roots from config file paths.
 *
 * @param configFiles - Array of config file paths
 * @returns Array of project root directories
 */
export function getProjectRoots(configFiles: readonly string[]): string[] {
  return configFiles.map((f) => dirname(f));
}
