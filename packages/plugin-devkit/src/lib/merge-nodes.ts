import type { CreateNodesResult, ProjectConfiguration } from '@nx/devkit';

type PartialProjectConfiguration = Omit<ProjectConfiguration, 'root'> &
  Partial<Pick<ProjectConfiguration, 'root'>>;

/**
 * Merge multiple CreateNodesResult arrays into a single result.
 * Handles merging of projects and external nodes.
 *
 * @param results - Array of CreateNodesResult to merge
 * @returns Merged CreateNodesResult
 */
export function mergeCreateNodesResults(
  results: CreateNodesResult[],
): CreateNodesResult {
  const merged: CreateNodesResult = {
    projects: {},
  };

  for (const result of results) {
    if (result.projects) {
      for (const [projectRoot, projectConfig] of Object.entries(
        result.projects,
      )) {
        if (merged.projects![projectRoot]) {
          // Merge with existing project config
          merged.projects![projectRoot] = mergeProjectConfigs(
            merged.projects![projectRoot],
            projectConfig,
          );
        } else {
          merged.projects![projectRoot] = projectConfig;
        }
      }
    }

    if (result.externalNodes) {
      merged.externalNodes = {
        ...merged.externalNodes,
        ...result.externalNodes,
      };
    }
  }

  return merged;
}

/**
 * Merge two project configurations, combining targets and other properties.
 */
function mergeProjectConfigs(
  existing: PartialProjectConfiguration,
  incoming: PartialProjectConfiguration,
): PartialProjectConfiguration {
  return {
    ...existing,
    ...incoming,
    targets: {
      ...existing.targets,
      ...incoming.targets,
    },
    tags: [...(existing.tags ?? []), ...(incoming.tags ?? [])],
    metadata: {
      ...existing.metadata,
      ...incoming.metadata,
    },
  };
}

/**
 * Extract project root from a file path (removes the filename).
 *
 * @param filePath - Full path to a file
 * @returns Directory path
 */
export function getProjectRootFromFile(filePath: string): string {
  const lastSlash = filePath.lastIndexOf('/');
  return lastSlash === -1 ? '' : filePath.substring(0, lastSlash);
}
