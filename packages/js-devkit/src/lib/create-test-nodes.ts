import { createNodesV2 as nxVitestCreateNodesV2 } from '@nx/vitest';
import type { CreateNodesV2 } from '@nx/devkit';

/**
 * Default options for Vitest node creation.
 * These can be overridden by passing options to the plugin.
 */
const DEFAULT_OPTIONS = {
  targetName: 'test',
  ciTargetName: 'test-ci',
};

/**
 * CreateNodesV2 implementation that wraps @nx/vitest with sensible defaults.
 * Exports the same interface as @nx/vitest.createNodesV2
 *
 * Pattern: vitest.config.{js,ts,mjs,mts} (or similar)
 */
export const createTestNodesV2: CreateNodesV2 = [
  nxVitestCreateNodesV2[0],
  async (configFiles, options, context) => {
    return nxVitestCreateNodesV2[1](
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
 * The glob pattern used to match Vitest config files.
 */
export const VITEST_CONFIG_PATTERN = nxVitestCreateNodesV2[0];
