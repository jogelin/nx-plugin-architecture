// @ts-expect-error - Nx plugin exports are not typed for nodenext resolution
import { createNodesV2 as nxTsCreateNodesV2 } from '@nx/js/typescript';
import type { CreateNodesV2 } from '@nx/devkit';

/**
 * Default options for TypeScript build node creation.
 * These can be overridden by passing options to the plugin.
 */
const DEFAULT_OPTIONS = {
  typecheck: {
    targetName: 'typecheck',
  },
  build: {
    targetName: 'build',
    configName: 'tsconfig.lib.json',
    buildDepsName: 'build-deps',
    watchDepsName: 'watch-deps',
  },
};

/**
 * CreateNodesV2 implementation that wraps @nx/js/typescript with sensible defaults.
 * Exports the same interface as @nx/js/typescript.createNodesV2
 *
 * Pattern: tsconfig*.json (or similar TypeScript config pattern)
 */
export const createBuildNodesV2: CreateNodesV2 = [
  nxTsCreateNodesV2[0],
  async (configFiles, options, context) => {
    return nxTsCreateNodesV2[1](
      configFiles,
      {
        ...DEFAULT_OPTIONS,
        ...(options as object),
      },
      context,
    );
  },
];

/**
 * The glob pattern used to match TypeScript config files.
 */
export const TYPESCRIPT_CONFIG_PATTERN = nxTsCreateNodesV2[0];
