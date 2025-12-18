// @ts-expect-error - Nx plugin exports are not typed for nodenext resolution
import { createNodesV2 as nxEslintCreateNodesV2 } from '@nx/eslint/plugin';
import type { CreateNodesV2 } from '@nx/devkit';

/**
 * Default options for ESLint node creation.
 * These can be overridden by passing options to the plugin.
 */
const DEFAULT_OPTIONS = {
  targetName: 'lint',
};

/**
 * CreateNodesV2 implementation that wraps @nx/eslint/plugin with sensible defaults.
 * Exports the same interface as @nx/eslint/plugin.createNodesV2
 *
 * Pattern: eslint.config.{js,cjs,mjs,ts,cts,mts}
 */
export const createNodesV2: CreateNodesV2 = [
  nxEslintCreateNodesV2[0],
  async (configFiles, options, context) => {
    return nxEslintCreateNodesV2[1](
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
 * The glob pattern used to match ESLint config files.
 */
export const ESLINT_CONFIG_PATTERN = nxEslintCreateNodesV2[0];
