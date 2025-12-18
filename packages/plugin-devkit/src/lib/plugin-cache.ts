import { readJsonFile, writeJsonFile } from '@nx/devkit';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error - Internal Nx API
import { hashObject } from 'nx/src/devkit-internals';
// @ts-expect-error - Internal Nx API
import { workspaceDataDirectory } from 'nx/src/utils/cache-directory';

/**
 * Re-export internal Nx utilities for hashing and cache directory.
 */
export { hashObject, workspaceDataDirectory };

/**
 * Re-export calculateHashesForCreateNodes from internal Nx API.
 */
// @ts-expect-error - Internal Nx API
export { calculateHashesForCreateNodes } from '@nx/devkit/src/utils/calculate-hash-for-create-nodes';

/**
 * Creates a cache path for a plugin based on plugin name and options hash.
 *
 * @param pluginName - The name of the plugin (used in cache filename)
 * @param options - The plugin options to hash
 * @returns The full path to the cache file
 */
export function createCachePath(pluginName: string, options: unknown): string {
  const optionsHash = hashObject(options);
  const safeName = pluginName.replace(/[^a-zA-Z0-9-]/g, '-');
  return join(workspaceDataDirectory, `${safeName}-${optionsHash}.hash`);
}

/**
 * Reads cached targets from disk.
 * Returns an empty object if caching is disabled or cache doesn't exist.
 *
 * @param cachePath - The path to the cache file
 * @returns The cached targets record
 */
export function readTargetsCache<T>(cachePath: string): Record<string, T> {
  if (process.env.NX_CACHE_PROJECT_GRAPH === 'false') {
    return {};
  }
  if (!existsSync(cachePath)) {
    return {};
  }
  return readJsonFile(cachePath);
}

/**
 * Writes targets to the cache file.
 *
 * @param cachePath - The path to the cache file
 * @param results - The targets to cache
 */
export function writeTargetsToCache<T>(
  cachePath: string,
  results: Record<string, T>,
): void {
  writeJsonFile(cachePath, results);
}

/**
 * A helper class for managing plugin target caching.
 * Provides a cleaner API for cache operations.
 */
export class PluginCache<T> {
  private cache: Record<string, T>;
  private readonly cachePath: string;

  constructor(pluginName: string, options: unknown) {
    this.cachePath = createCachePath(pluginName, options);
    this.cache = readTargetsCache<T>(this.cachePath);
  }

  /**
   * Gets a cached value or computes and caches it.
   */
  async getOrCompute(hash: string, compute: () => Promise<T>): Promise<T> {
    if (!(hash in this.cache)) {
      this.cache[hash] = await compute();
    }
    return this.cache[hash];
  }

  /**
   * Writes the cache to disk. Call this in a finally block.
   */
  persist(): void {
    writeTargetsToCache(this.cachePath, this.cache);
  }
}
