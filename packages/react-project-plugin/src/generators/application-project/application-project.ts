import type { Tree } from '@nx/devkit';
import { formatFiles } from '@nx/devkit';
import { applicationGenerator } from '@nx/react';

import type { ReactApplicationProjectGeneratorSchema } from './schema.js';

/**
 * Schema for @nx/react:application generator.
 */
interface NxReactApplicationSchema {
  name: string;
  directory: string;
  bundler?: 'vite' | 'webpack' | 'rspack';
  unitTestRunner?: 'jest' | 'vitest' | 'none';
  e2eTestRunner?: 'playwright' | 'cypress' | 'none';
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
  routing?: boolean;
}

/**
 * Generator that creates a React application project with opinionated defaults.
 * Wraps @nx/react:application with pre-configured options for consistency.
 */
export async function applicationProjectGenerator(
  tree: Tree,
  options: ReactApplicationProjectGeneratorSchema,
) {
  const normalizedOptions = normalizeOptions(options);

  await applicationGenerator(
    tree,
    normalizedOptions as Parameters<typeof applicationGenerator>[1],
  );

  await formatFiles(tree);
}

/**
 * Normalizes user options into @nx/react:application schema with opinionated defaults.
 */
function normalizeOptions(
  options: ReactApplicationProjectGeneratorSchema,
): NxReactApplicationSchema {
  // Derive name from directory if not provided
  const name = options.name ?? options.directory.split('/').pop()!;

  return {
    name,
    directory: options.directory,
    bundler: 'vite',
    unitTestRunner: 'vitest',
    e2eTestRunner: 'playwright',
    linter: 'eslint',
    style: 'css',
    useProjectJson: false,
    addPlugin: false,
    strict: true,
    routing: true,
  };
}

export default applicationProjectGenerator;
