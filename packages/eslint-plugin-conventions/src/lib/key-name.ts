import type { TSESTree } from '@interlace/eslint-devkit';
import { staticString } from '@interlace/eslint-devkit';

/** The name a key spells: `['name']` names the same property as `name`. */
export const keyName = (
  computed: boolean,
  key: TSESTree.Node,
): string | null =>
  computed ? staticString(key) : key.type === 'Identifier' ? key.name : null;
