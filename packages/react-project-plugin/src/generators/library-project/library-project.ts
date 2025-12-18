import type { Tree } from '@nx/devkit';
import { formatFiles } from '@nx/devkit';
import { libraryGenerator } from '@nx/react';

import type { ReactLibraryProjectGeneratorSchema } from './schema.js';

/**
 * Schema for @nx/react:library generator.
 */
interface NxReactLibrarySchema {
  name: string;
  directory: string;
  buildable?: boolean;
  bundler?: 'vite' | 'rollup' | 'none';
  unitTestRunner?: 'jest' | 'vitest' | 'none';
  linter?: 'eslint' | 'none';
  style?:
    | 'css'
    | 'scss'
    | 'less'
    | 'styled-components'
    | '@emotion/styled'
    | 'styled-jsx'
    | 'none';
  useProjectJson?: boolean;
  addPlugin?: boolean;
  strict?: boolean;
}

/**
 * Generator that creates a React library project with opinionated defaults.
 * Wraps @nx/react:library with pre-configured options for consistency.
 */
export async function libraryProjectGenerator(
  tree: Tree,
  options: ReactLibraryProjectGeneratorSchema,
) {
  const normalizedOptions = normalizeOptions(options);

  await libraryGenerator(
    tree,
    normalizedOptions as Parameters<typeof libraryGenerator>[1],
  );

  await formatFiles(tree);
}

/**
 * Normalizes user options into @nx/react:library schema with opinionated defaults.
 */
function normalizeOptions(
  options: ReactLibraryProjectGeneratorSchema,
): NxReactLibrarySchema {
  // Derive name from directory if not provided
  const name = options.name ?? options.directory.split('/').pop()!;

  return {
    name,
    directory: options.directory,
    buildable: true,
    bundler: 'vite',
    unitTestRunner: 'vitest',
    linter: 'eslint',
    style: 'css',
    useProjectJson: false,
    addPlugin: false,
    strict: true,
  };
}

export default libraryProjectGenerator;
