import { describe, it, expect } from 'vitest';
import {
  mergeCreateNodesResults,
  getProjectRootFromFile,
} from './merge-nodes.js';

describe('mergeCreateNodesResults', () => {
  it('should merge empty results', () => {
    const result = mergeCreateNodesResults([]);
    expect(result).toEqual({ projects: {} });
  });

  it('should merge single result', () => {
    const result = mergeCreateNodesResults([
      {
        projects: {
          'packages/test': {
            root: 'packages/test',
            targets: { build: { command: 'echo build' } },
          },
        },
      },
    ]);

    expect(result.projects!['packages/test']).toBeDefined();
    expect(result.projects!['packages/test'].targets!['build']).toBeDefined();
  });

  it('should merge multiple results with same project', () => {
    const result = mergeCreateNodesResults([
      {
        projects: {
          'packages/test': {
            root: 'packages/test',
            targets: { build: { command: 'echo build' } },
            tags: ['type:lib'],
          },
        },
      },
      {
        projects: {
          'packages/test': {
            root: 'packages/test',
            targets: { lint: { command: 'echo lint' } },
            tags: ['scope:shared'],
          },
        },
      },
    ]);

    expect(result.projects!['packages/test'].targets!['build']).toBeDefined();
    expect(result.projects!['packages/test'].targets!['lint']).toBeDefined();
    expect(result.projects!['packages/test'].tags).toContain('type:lib');
    expect(result.projects!['packages/test'].tags).toContain('scope:shared');
  });
});

describe('getProjectRootFromFile', () => {
  it('should extract project root from file path', () => {
    expect(getProjectRootFromFile('packages/test/package.json')).toBe(
      'packages/test',
    );
  });

  it('should handle root level files', () => {
    expect(getProjectRootFromFile('package.json')).toBe('');
  });
});
