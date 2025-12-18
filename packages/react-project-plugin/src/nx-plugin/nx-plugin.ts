import {
  type CreateNodesContextV2,
  createNodesFromFiles,
  type CreateNodesV2,
  type ProjectConfiguration,
} from '@nx/devkit';
import { createNodesV2 as viteCreateNodesV2 } from '@huge-nx/vite-devkit';
import { createNodesV2 as eslintCreateNodesV2 } from '@huge-nx/eslint-devkit';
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
export const PLUGIN_NAME = '@huge-nx/react-project-plugin';

/**
 * Options for the React project plugin.
 */
export interface ReactProjectPluginOptions {
  /**
   * Tags to automatically add to React projects.
   * @default ['type:lib', 'stack:react']
   */
  tags?: string[];
}

/**
 * Sub-plugins used by the React project plugin.
 */
const SUB_PLUGINS: SubPlugin[] = [
  { createNodesV2: viteCreateNodesV2 },
  { createNodesV2: eslintCreateNodesV2 },
];

type ReactProjectTargets = Awaited<ReturnType<typeof buildReactProjectTargets>>;

const packageJsonGlob = '**/package.json';

export const createNodesV2: CreateNodesV2<ReactProjectPluginOptions> = [
  packageJsonGlob,
  async (configFiles, options, context) => {
    const cache = new PluginCache<ReactProjectTargets>(PLUGIN_NAME, options);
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
            buildReactProjectTargets(projectRoot, normalizedOptions, context),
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

async function buildReactProjectTargets(
  projectRoot: string,
  options: ReactProjectPluginOptions,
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
      technologies: ['react', 'vite', 'typescript'],
      description: 'React library project',
    };
  }

  return { targets, metadata, tags };
}

function normalizeOptions(
  options: ReactProjectPluginOptions | undefined,
): ReactProjectPluginOptions {
  options ??= {};
  options.tags ??= ['type:lib', 'stack:react'];
  return options;
}
