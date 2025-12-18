import type {
  CreateNodesContextV2,
  CreateNodesFunctionV2,
  CreateNodesV2,
  ProjectConfiguration,
} from '@nx/devkit';
import { findProjectFiles } from './find-files.js';

/**
 * Represents collected project configuration from sub-plugins.
 */
export interface CollectedProjectConfig {
  targets: ProjectConfiguration['targets'];
  metadata: ProjectConfiguration['metadata'];
}

/**
 * A sub-plugin definition for collecting targets.
 */
export interface SubPlugin {
  /**
   * The createNodesV2 tuple from the sub-plugin.
   */
  createNodesV2: CreateNodesV2;

  /**
   * Optional options to pass to the sub-plugin.
   */
  options?: Record<string, unknown>;
}

/**
 * Collects targets from a createNodesV2 result array.
 * Merges all targets and metadata from all projects in the result.
 *
 * @param result - The result from calling createNodesV2[1]
 * @returns Merged targets and metadata
 */
export function collectTargetsFromResult(
  result: Awaited<ReturnType<CreateNodesFunctionV2>>,
): CollectedProjectConfig {
  const targets: ProjectConfiguration['targets'] = {};
  let metadata: ProjectConfiguration['metadata'];

  for (const [, nodeResult] of result) {
    if (nodeResult.projects) {
      for (const projectConfig of Object.values(nodeResult.projects)) {
        const config = projectConfig as ProjectConfiguration;
        Object.assign(targets, config.targets);
        if (config.metadata) {
          metadata = { ...metadata, ...config.metadata };
        }
      }
    }
  }

  return { targets, metadata };
}

/**
 * Applies a sub-plugin to a project and collects its targets.
 *
 * @param projectRoot - The project root directory
 * @param subPlugin - The sub-plugin to apply
 * @param context - The Nx create nodes context
 * @returns Collected targets and metadata, or null if no configs found
 */
export async function applySubPlugin(
  projectRoot: string,
  subPlugin: SubPlugin,
  context: CreateNodesContextV2,
): Promise<CollectedProjectConfig | null> {
  const pattern = subPlugin.createNodesV2[0];
  const configFiles = await findProjectFiles(projectRoot, pattern);

  if (configFiles.length === 0) {
    return null;
  }

  const result = await subPlugin.createNodesV2[1](
    configFiles,
    subPlugin.options ?? {},
    context,
  );

  return collectTargetsFromResult(result);
}

/**
 * Applies multiple sub-plugins to a project and merges their targets.
 *
 * @param projectRoot - The project root directory
 * @param subPlugins - Array of sub-plugins to apply
 * @param context - The Nx create nodes context
 * @returns Merged targets and metadata from all sub-plugins
 */
export async function applySubPlugins(
  projectRoot: string,
  subPlugins: SubPlugin[],
  context: CreateNodesContextV2,
): Promise<CollectedProjectConfig> {
  const targets: ProjectConfiguration['targets'] = {};
  let metadata: ProjectConfiguration['metadata'];

  for (const subPlugin of subPlugins) {
    const result = await applySubPlugin(projectRoot, subPlugin, context);
    if (result) {
      Object.assign(targets, result.targets);
      if (result.metadata) {
        metadata = { ...metadata, ...result.metadata };
      }
    }
  }

  return { targets, metadata };
}
