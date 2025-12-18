import {
  type CreateNodesContextV2,
  createNodesFromFiles,
  type CreateNodesV2,
  type ProjectConfiguration,
} from '@nx/devkit';
import {
  createBuildNodesV2,
  createTestNodesV2,
} from '@huge-nx/js-devkit';
import {
  createNodesV2 as eslintCreateNodesV2,
} from '@huge-nx/eslint-devkit';
import {
  PluginCache,
  calculateHashesForCreateNodes,
  filterValidProjects,
  getProjectRoots,
  applySubPlugins,
  type SubPlugin,
} from '@huge-nx/plugin-devkit';

/**
 * Plugin name for identification.
 */
export const PLUGIN_NAME = '@huge-nx/js-project-plugin';

/**
 * Options for the JS project plugin.
 */
export interface JsProjectPluginOptions {
  /**
   * Tags to automatically add to JS projects.
   * @default ['type:lib', 'stack:js']
   */
  tags?: string[];
}

/**
 * Sub-plugins used by the JS project plugin.
 */
const SUB_PLUGINS: SubPlugin[] = [
  { createNodesV2: createBuildNodesV2 },
  { createNodesV2: createTestNodesV2 },
  { createNodesV2: eslintCreateNodesV2 },
];

type JsProjectTargets = Awaited<ReturnType<typeof buildJsProjectTargets>>;

const packageJsonGlob = '**/package.json';

export const createNodesV2: CreateNodesV2<JsProjectPluginOptions> = [
  packageJsonGlob,
  async (configFiles, options, context) => {
    const cache = new PluginCache<JsProjectTargets>(PLUGIN_NAME, options);
    const normalizedOptions = normalizeOptions(options);

    const validConfigFiles = filterValidProjects(configFiles, context);
    const projectRoots = getProjectRoots(validConfigFiles);

    const hashes = await calculateHashesForCreateNodes(
      projectRoots,
      normalizedOptions,
      context,
    );

    try {
      return await createNodesFromFiles(
        async (_configFilePath, _options, context, idx) => {
          const projectRoot = projectRoots[idx];
          const hash = hashes[idx];

          const result = await cache.getOrCompute(hash, () =>
            buildJsProjectTargets(projectRoot, normalizedOptions, context),
          );

          const { targets, metadata, tags } = result;

          if (!targets || Object.keys(targets).length === 0) {
            return { projects: {} };
          }

          return {
            projects: {
              [projectRoot]: {
                root: projectRoot,
                targets,
                metadata,
                tags,
              },
            },
          };
        },
        validConfigFiles,
        normalizedOptions,
        context,
      );
    } finally {
      cache.persist();
    }
  },
];

async function buildJsProjectTargets(
  projectRoot: string,
  options: JsProjectPluginOptions,
  context: CreateNodesContextV2,
): Promise<Pick<ProjectConfiguration, 'targets' | 'metadata' | 'tags'>> {
  const tags: string[] = [...(options.tags ?? [])];

  // Apply all sub-plugins and collect their targets
  const { targets, metadata: subMetadata } = await applySubPlugins(
    projectRoot,
    SUB_PLUGINS,
    context,
  );

  // Add plugin metadata if we have any targets
  let metadata = subMetadata;
  if (targets && Object.keys(targets).length > 0) {
    metadata = {
      ...metadata,
      technologies: ['typescript', 'vitest'],
      description: 'TypeScript library project',
    };
  }

  return { targets, metadata, tags };
}

function normalizeOptions(
  options: JsProjectPluginOptions | undefined,
): JsProjectPluginOptions {
  options ??= {};
  options.tags ??= ['type:lib', 'stack:js'];
  return options;
}
