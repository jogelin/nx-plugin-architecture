import type { Tree } from '@nx/devkit';
import { formatFiles } from '@nx/devkit';
import { libraryGenerator } from '@nx/js';

import type { JsProjectGeneratorSchema } from './schema.js';

// Define the library schema type locally to avoid module resolution issues
interface NxJsLibrarySchema {
  name: string;
  directory: string;
  buildable?: boolean;
  bundler?: 'tsc' | 'swc' | 'rollup' | 'vite' | 'esbuild' | 'none';
  unitTestRunner?: 'jest' | 'vitest' | 'none';
  linter?: 'eslint' | 'none';
  useProjectJson?: boolean;
  strict?: boolean;
}

/**
 * Generator that creates a TypeScript library project with opinionated defaults.
 * Wraps @nx/js:library with pre-configured options for consistency.
 */
export async function jsProjectGenerator(
  tree: Tree,
  options: JsProjectGeneratorSchema,
) {
  const normalizedOptions = normalizeOptions(options);

  // Cast to any to bypass strict type checking - schema is correct
  await libraryGenerator(tree, normalizedOptions as Parameters<typeof libraryGenerator>[1]);

  await formatFiles(tree);
}

/**
 * Normalizes user options into @nx/js:library schema with opinionated defaults.
 */
function normalizeOptions(
  options: JsProjectGeneratorSchema,
): NxJsLibrarySchema {
  return {
    name: options.name,
    directory: options.directory,
    buildable: true,
    bundler: 'tsc',
    unitTestRunner: 'vitest',
    linter: 'eslint',
    useProjectJson: false,
    strict: true,
  };
}

export default jsProjectGenerator;
