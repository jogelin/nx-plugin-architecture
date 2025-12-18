import { createNodesV2 as nxViteCreateNodesV2 } from '@nx/vite/plugin';
import type { CreateNodesV2 } from '@nx/devkit';

/**
 * Default options for Vite node creation.
 * These can be overridden by passing options to the plugin.
 */
const DEFAULT_OPTIONS = {
  buildTargetName: 'build',
  testTargetName: 'test',
  devTargetName: 'serve',
  previewTargetName: 'preview',
  serveStaticTargetName: 'serve-static',
  typecheckTargetName: 'typecheck',
  buildDepsTargetName: 'build-deps',
  watchDepsTargetName: 'watch-deps',
};

/**
 * CreateNodesV2 implementation that wraps @nx/vite/plugin with sensible defaults.
 * Exports the same interface as @nx/vite/plugin.createNodesV2
 *
 * Pattern: vite.config.{js,ts,mjs,mts}
 */
export const createNodesV2: CreateNodesV2 = [
  nxViteCreateNodesV2[0],
  async (configFiles, options, context) => {
    return nxViteCreateNodesV2[1](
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
 * The glob pattern used to match Vite config files.
 */
export const VITE_CONFIG_PATTERN = nxViteCreateNodesV2[0];
