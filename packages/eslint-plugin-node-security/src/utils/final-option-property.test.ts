import { describe, expect, it } from 'vitest';
import type { TSESTree } from '@interlace/eslint-devkit';
import { finalOptionProperty } from './final-option-property';
import { optionProperty } from './node-call';

const prop = (name: string) =>
  ({
    type: 'Property',
    key: { type: 'Identifier', name },
    computed: false,
  }) as unknown as TSESTree.Property;
const spread = () =>
  ({ type: 'SpreadElement' }) as unknown as TSESTree.SpreadElement;
const object = (
  ...properties: (TSESTree.Property | TSESTree.SpreadElement)[]
) =>
  ({
    type: 'ObjectExpression',
    properties,
  }) as unknown as TSESTree.ObjectExpression;

describe('finalOptionProperty', () => {
  it('finds a key that follows a spread, because the key overrides it', () => {
    const mode = prop('mode');
    expect(finalOptionProperty(object(spread(), mode), 'mode')).toBe(mode);
  });

  it('gives up on a key a later spread can replace', () => {
    expect(
      finalOptionProperty(object(prop('mode'), spread()), 'mode'),
    ).toBeNull();
  });
});

describe('optionProperty', () => {
  it('gives up on any spread', () => {
    expect(optionProperty(object(spread(), prop('mode')), 'mode')).toBeNull();
  });
});
