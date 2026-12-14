import { AST_NODE_TYPES, type TSESTree } from '@interlace/eslint-devkit';
import { optionProperty } from './node-call';

/**
 * The property of `object` that decides the value of `key`, or null.
 *
 * `optionProperty` gives up on any spread, but a spread BEFORE the key is
 * overridden by it (`{ ...opts, mode: 0o777 }`), so only a spread AFTER the
 * key (`{ mode: 0o600, ...opts }`) hides the final value. Look at what
 * follows the last spread.
 */
export function finalOptionProperty(
  object: TSESTree.ObjectExpression,
  key: string,
): TSESTree.Property | null {
  const spread = object.properties.findLastIndex(
    (property) => property.type === AST_NODE_TYPES.SpreadElement,
  );
  return optionProperty(
    { ...object, properties: object.properties.slice(spread + 1) },
    key,
  );
}
