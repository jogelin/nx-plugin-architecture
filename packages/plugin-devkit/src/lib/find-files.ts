import { join } from 'path';
import { workspaceRoot } from '@nx/devkit';
import { globWithWorkspaceContext } from 'nx/src/utils/workspace-context.js';

/**
 * Find files in a project directory matching a glob pattern.
 * Uses Nx's workspace-aware globbing for efficient file discovery.
 *
 * @param projectRoot - The root directory of the project (relative to workspace)
 * @param pattern - Glob pattern to match files (e.g., 'vite.config.{js,ts,mjs,mts}')
 * @returns Array of file paths relative to workspace root
 */
export async function findProjectFiles(
  projectRoot: string,
  pattern: string,
): Promise<string[]> {
  // Convert the pattern to be relative to the project root
  const projectPattern = join(projectRoot, pattern);

  const files = await globWithWorkspaceContext(workspaceRoot, [projectPattern]);

  return files;
}

/**
 * Check if a specific config file exists in a project.
 *
 * @param projectRoot - The root directory of the project (relative to workspace)
 * @param pattern - Glob pattern to match files
 * @returns True if at least one matching file exists
 */
export async function hasProjectFile(
  projectRoot: string,
  pattern: string,
): Promise<boolean> {
  const files = await findProjectFiles(projectRoot, pattern);
  return files.length > 0;
}
