import { describe, it, expect, vi } from 'vitest';
import { findProjectFiles, hasProjectFile } from './find-files.js';

vi.mock('nx/src/utils/workspace-context.js', () => ({
  globWithWorkspaceContext: vi.fn().mockResolvedValue([]),
}));

vi.mock('@nx/devkit', () => ({
  workspaceRoot: '/test/workspace',
}));

describe('findProjectFiles', () => {
  it('should return empty array when no files match', async () => {
    const result = await findProjectFiles('packages/test', '*.config.ts');
    expect(result).toEqual([]);
  });
});

describe('hasProjectFile', () => {
  it('should return false when no files match', async () => {
    const result = await hasProjectFile('packages/test', '*.config.ts');
    expect(result).toBe(false);
  });
});
