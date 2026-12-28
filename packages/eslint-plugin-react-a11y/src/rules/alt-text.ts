/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: alt-text
 * Enforce alt text on images with user impact context
 * Matches jsx-a11y naming convention
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import { attributeValue, findAttribute } from '../utils/jsx-static';
import { isStaticallyHidden } from '../utils/visibility';

type MessageIds =
  | 'missingAlt'
  | 'emptyAlt'
  | 'addDescriptiveAlt'
  | 'useEmptyAlt'
  | 'preferEmptyAltOverPresentation'
  | 'objectMissingAlternative'
  | 'areaMissingAlternative'
  | 'inputImageMissingAlternative';

export interface Options {
  /** Allow aria-label as alternative to alt text. Default: false */
  allowAriaLabel?: boolean;

  /** Allow aria-labelledby as alternative to alt text. Default: false */
  allowAriaLabelledby?: boolean;

  /**
   * Custom component names that should be checked as `<img>` (next/image,
   * Chakra Image, MUI Avatar, framework-specific components). Without this
   * the rule misses every React project that wraps native img — which is
   * most of them. Mirrors the `img: [...]` option in eslint-plugin-jsx-a11y.
   */
  img?: string[];

  /** Custom components checked as `<object>`. */
  object?: string[];

  /** Custom components checked as `<area>`. */
  area?: string[];

  /** Custom components checked as `<input type="image">`. */
  inputImage?: string[];

  /**
   * jsx-a11y's spelling of `inputImage`: custom components checked as
   * `<input type="image">`. Merged with `inputImage` when both are set.
   */
  'input[type="image"]'?: string[];

  /**
   * The element kinds to check, any of `img`, `object`, `area` and
   * `input[type="image"]`. Default: all four, as in jsx-a11y; a kind left out
   * is not checked, nor are the custom components listed for it.
   */
  elements?: string[];
}

type RuleOptions = [Options?];

/**
 * Anchor node after which ` alt="…"` gets inserted by the autofix/suggestions:
 * the last attribute when one exists, else the element name itself.
 */
export const getAltInsertionAnchor = (
  node: TSESTree.JSXOpeningElement,
):
  | TSESTree.JSXAttribute
  | TSESTree.JSXSpreadAttribute
  | TSESTree.JSXTagNameExpression =>
  node.attributes[node.attributes.length - 1] || node.name;

export const altText = createRule<RuleOptions, MessageIds>({
  name: 'alt-text',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'jsx_a11y/alt-text',
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/alt-text.md',
      description: 'Enforce alt text on images',
      wcag: 'WCAG 1.1.1',
      confidence: 'high',
    },
    fixable: 'code',
    hasSuggestions: true,
    messages: {
      // 🎯 Token optimization: 45% reduction (51→28 tokens) - image alt text improves accessibility
      missingAlt: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Image missing alt text',
        wcag: 'WCAG 1.1.1',
        description: 'Image missing alt text',
        severity: 'HIGH',
        fix: 'Add alt="Descriptive text about image"',
        documentationLink: 'https://www.w3.org/WAI/tutorials/images/',
      }),
      emptyAlt: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Empty Alt Text',
        description: 'Empty alt text detected',
        severity: 'LOW',
        fix: 'Consider: {{consideration}}',
        documentationLink:
          'https://www.w3.org/WAI/tutorials/images/decorative/',
      }),
      addDescriptiveAlt: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Add Descriptive Alt',
        description: 'Add descriptive alt text',
        severity: 'LOW',
        fix: 'alt="Descriptive text about image content"',
        documentationLink:
          'https://www.w3.org/WAI/tutorials/images/informative/',
      }),
      useEmptyAlt: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Empty Alt',
        description: 'Use empty alt for decorative images',
        severity: 'LOW',
        fix: 'alt="" (for decorative images only)',
        documentationLink:
          'https://www.w3.org/WAI/tutorials/images/decorative/',
      }),
      preferEmptyAltOverPresentation: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Prefer alt="" over role="presentation"',
        description:
          'Image with role="presentation" should use alt="" instead. First rule of ARIA: do not use ARIA when native HTML can express the same intent.',
        severity: 'MEDIUM',
        fix: 'Replace role="presentation" with alt="" — the empty alt already marks the image as decorative.',
        documentationLink:
          'https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/#1stnotuseit',
      }),
      objectMissingAlternative: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Embedded object missing text alternative',
        wcag: 'WCAG 1.1.1',
        description:
          'Embedded <object> elements must have alternative text via inner text, aria-label, aria-labelledby, or title.',
        severity: 'HIGH',
        fix: 'Add aria-label="..." or inner text describing the object content.',
        documentationLink:
          'https://www.w3.org/WAI/WCAG21/Techniques/general/G94',
      }),
      areaMissingAlternative: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Image-map <area> missing text alternative',
        wcag: 'WCAG 1.1.1',
        description:
          'Each <area> in an image map must have a text alternative via alt, aria-label, or aria-labelledby.',
        severity: 'HIGH',
        fix: 'Add alt="region description" so screen-reader users can navigate the map.',
        documentationLink: 'https://www.w3.org/WAI/WCAG21/Techniques/html/H24',
      }),
      inputImageMissingAlternative: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: '<input type="image"> missing text alternative',
        wcag: 'WCAG 1.1.1',
        description:
          '<input type="image"> elements must have a text alternative via alt, aria-label, or aria-labelledby — they act as buttons but render an image.',
        severity: 'HIGH',
        fix: 'Add alt="action description" (what does clicking this submit?).',
        documentationLink: 'https://www.w3.org/WAI/WCAG21/Techniques/html/H36',
      }),
    },
    // Shape of upstream's schema (rules/alt-text.js, v6.10.2) added to ours:
    // `elements` and the `input[type="image"]` key, no `additionalProperties:
    // false`. Both new keys are read.
    schema: [
      {
        type: 'object',
        properties: {
          elements: { type: 'array', items: { type: 'string' } },
          'input[type="image"]': { type: 'array', items: { type: 'string' } },
          allowAriaLabel: { type: 'boolean', default: false },
          allowAriaLabelledby: { type: 'boolean', default: false },
          img: { type: 'array', items: { type: 'string' }, default: [] },
          object: { type: 'array', items: { type: 'string' }, default: [] },
          area: { type: 'array', items: { type: 'string' }, default: [] },
          inputImage: { type: 'array', items: { type: 'string' }, default: [] },
        },
      },
    ],
  },
  defaultOptions: [
    {
      allowAriaLabel: false,
      allowAriaLabelledby: false,
      img: [],
      object: [],
      area: [],
      inputImage: [],
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let allowAriaLabel: boolean;
    let allowAriaLabelledby: boolean;
    let imgComponents: string[];
    let objectComponents: string[];
    let areaComponents: string[];
    let inputImageComponents: string[];
    let checkedKinds: ReadonlySet<Kind>;
    let importedImageComponents: Set<string>;
    const IMAGE_MODULE =
      /^(next\/image|next\/legacy\/image|next\/future\/image)$/;

    type Kind = 'img' | 'object' | 'area' | 'inputImage';

    /** jsx-a11y's `elements` names, by the kind each one switches on. */
    const KIND_BY_ELEMENT: Readonly<Record<string, Kind>> = {
      img: 'img',
      object: 'object',
      area: 'area',
      'input[type="image"]': 'inputImage',
    };

    const collectImageImports = (program: TSESTree.Program): void => {
      for (const statement of program.body) {
        if (
          statement.type !== 'ImportDeclaration' ||
          typeof statement.source.value !== 'string' ||
          !IMAGE_MODULE.test(statement.source.value)
        ) {
          continue;
        }
        for (const specifier of statement.specifiers) {
          // DEFAULT import only. `next/image` also exports `getImageProps`, a helper
          // that returns props — not a JSX component. Accepting named specifiers made
          // `import { getImageProps as Image }` an image component and reported alt-text
          // on a call that never renders anything.
          if (specifier.type === 'ImportDefaultSpecifier') {
            importedImageComponents.add(specifier.local.name);
          }
        }
      }
    };

    const classify = (node: TSESTree.JSXOpeningElement): Kind | null => {
      if (node.name.type !== 'JSXIdentifier') return null;
      const name = node.name.name;
      if (
        name === 'img' ||
        imgComponents.includes(name) ||
        importedImageComponents.has(name)
      ) {
        return 'img';
      }
      if (name === 'object' || objectComponents.includes(name)) return 'object';
      if (name === 'area' || areaComponents.includes(name)) return 'area';
      // A custom component listed for `input[type="image"]` is one, as in
      // jsx-a11y; a plain <input> is one only with type="image".
      if (inputImageComponents.includes(name)) return 'inputImage';
      if (name === 'input') {
        const typeAttr = getAttr(node, 'type');
        const typeVal = typeAttr ? getStringValue(typeAttr) : null;
        if (typeVal === 'image') return 'inputImage';
      }
      return null;
    };

    const getAttr = (node: TSESTree.JSXOpeningElement, name: string) =>
      node.attributes.find(
        (a): a is TSESTree.JSXAttribute =>
          a.type === 'JSXAttribute' &&
          a.name.type === 'JSXIdentifier' &&
          a.name.name === name,
      );

    /**
     * The `alt` attribute when it renders one. `alt={undefined}` / `alt={null}`
     * render nothing: React drops the attribute, so the image has no alt.
     */
    const getAlt = (node: TSESTree.JSXOpeningElement) => {
      const attr = getAttr(node, 'alt');
      return attr && attributeValue(attr) !== undefined ? attr : undefined;
    };

    /** Returns the literal string value of an attribute, or null if dynamic / not a string. */
    // oxlint-disable-next-line consistent-function-scoping
    const getStringValue = (attr: TSESTree.JSXAttribute): string | null => {
      if (!attr.value) return ''; // <img alt /> — boolean-shorthand attribute
      const staticText = staticString(attr.value);
      if (staticText !== null) {
        return staticText;
      }
      return null;
    };

    const hasNonEmptyAttr = (
      node: TSESTree.JSXOpeningElement,
      name: string,
    ): boolean => {
      const attr = getAttr(node, name);
      if (!attr) return false;
      const v = getStringValue(attr);
      // Non-string (dynamic expression like aria-label={x}) is "has a value" —
      // we can't statically verify but it's user intent. Match jsx-a11y here.
      if (v === null) return true;
      return v.length > 0;
    };

    /** True when the element has role="presentation" or role="none". */
    const hasPresentationRole = (node: TSESTree.JSXOpeningElement): boolean => {
      const attr = getAttr(node, 'role');
      if (!attr) return false;
      const v = getStringValue(attr);
      return v === 'presentation' || v === 'none';
    };

    /**
     * <object>foo</object> is OK because the inner content is the text
     * alternative. It has to be content that renders: not `{undefined}`, an
     * empty fragment, or an element hidden from assistive technology.
     */
    const isFallback = (child: TSESTree.JSXChild): boolean => {
      switch (child.type) {
        case 'JSXText':
          return child.value.trim().length > 0;
        case 'JSXExpressionContainer': {
          const e = child.expression;
          // Synthetic ASTs may omit it: unknown content counts as content.
          if (!e) return true;
          if (e.type === 'JSXEmptyExpression') return false;
          if (e.type === 'Identifier') return e.name !== 'undefined';
          if (e.type !== 'Literal') return true;
          return typeof e.value === 'string'
            ? e.value.trim().length > 0
            : typeof e.value === 'number';
        }
        case 'JSXElement':
          return !isStaticallyHidden(child.openingElement);
        case 'JSXFragment':
          return child.children.some(isFallback);
        default:
          return false;
      }
    };

    // oxlint-disable-next-line consistent-function-scoping
    const hasAccessibleChild = (node: TSESTree.JSXOpeningElement): boolean => {
      const parent = node.parent;
      if (!parent || parent.type !== 'JSXElement') return false;
      return (
        findAttribute(node, 'children') !== undefined ||
        findAttribute(node, 'dangerouslySetInnerHTML') !== undefined ||
        (parent.children ?? []).some(isFallback)
      );
    };

    /** Aria-label/-labelledby gate (used as fallback for img when allowed,
     * and for object/area/input-image which always accept aria as alternatives). */
    const hasAria = (
      node: TSESTree.JSXOpeningElement,
      requireOptIn: boolean,
    ): boolean => {
      if (requireOptIn && !allowAriaLabel && !allowAriaLabelledby) return false;
      const labelledOK = !requireOptIn || allowAriaLabel;
      const byOK = !requireOptIn || allowAriaLabelledby;
      return (
        (labelledOK && hasNonEmptyAttr(node, 'aria-label')) ||
        (byOK && hasNonEmptyAttr(node, 'aria-labelledby'))
      );
    };

    /** Write `alt="text"`: over an `alt={undefined}`, or as a new attribute. */
    const setAlt = (
      fixer: TSESLint.RuleFixer,
      node: TSESTree.JSXOpeningElement,
      text: string,
    ) => {
      const unrendered = getAttr(node, 'alt');
      return unrendered
        ? fixer.replaceText(unrendered, `alt="${text}"`)
        : fixer.insertTextAfter(getAltInsertionAnchor(node), ` alt="${text}"`);
    };

    const checkImg = (node: TSESTree.JSXOpeningElement) => {
      const altAttr = getAlt(node);

      // alt present in any form is acceptable: getStringValue is exhaustive —
      // '' (boolean shorthand / empty = decorative), a non-empty string, or
      // null (dynamic expression — user knows what they're doing, match
      // jsx-a11y semantics). All three are OK, so the mere presence suffices.
      if (altAttr) return;

      // No alt. role="presentation" means decorative — but the right answer is alt="".
      if (hasPresentationRole(node)) {
        context.report({
          node,
          messageId: 'preferEmptyAltOverPresentation',
          fix: (fixer) =>
            fixer.insertTextAfter(getAltInsertionAnchor(node), ' alt=""'),
        });
        return;
      }

      // aria-label / aria-labelledby fallback (opt-in via options)
      if (hasAria(node, /* requireOptIn */ true)) return;

      // Truly missing
      context.report({
        node,
        messageId: 'missingAlt',
        suggest: [
          {
            messageId: 'addDescriptiveAlt',
            fix: (fixer) => setAlt(fixer, node, 'TODO: Add descriptive text'),
          },
          {
            messageId: 'useEmptyAlt',
            fix: (fixer) => setAlt(fixer, node, ''),
          },
        ],
      });
    };

    const checkObject = (node: TSESTree.JSXOpeningElement) => {
      // <object> is OK with any of: aria-label, aria-labelledby, title, accessible child
      if (hasAria(node, /* requireOptIn */ false)) return;
      if (hasNonEmptyAttr(node, 'title')) return;
      if (hasAccessibleChild(node)) return;
      context.report({ node, messageId: 'objectMissingAlternative' });
    };

    const checkArea = (node: TSESTree.JSXOpeningElement) => {
      if (hasAria(node, /* requireOptIn */ false)) return;
      // Any alt (empty, non-empty, or dynamic) is acceptable — see checkImg.
      if (getAlt(node)) return;
      context.report({ node, messageId: 'areaMissingAlternative' });
    };

    const checkInputImage = (node: TSESTree.JSXOpeningElement) => {
      if (hasAria(node, /* requireOptIn */ false)) return;
      // Any alt (empty, non-empty, or dynamic) is acceptable — see checkImg.
      if (getAlt(node)) return;
      context.report({ node, messageId: 'inputImageMissingAlternative' });
    };

    return {
      before() {
        const options = context.options[0] || {};
        ({
          allowAriaLabel = false,
          allowAriaLabelledby = false,
          img: imgComponents = [],
          object: objectComponents = [],
          area: areaComponents = [],
        } = options);
        inputImageComponents = [
          ...(options.inputImage ?? []),
          ...(options['input[type="image"]'] ?? []),
        ];
        const { elements } = options;
        checkedKinds = new Set(
          elements === undefined
            ? Object.values(KIND_BY_ELEMENT)
            : elements.flatMap((element) => KIND_BY_ELEMENT[element] ?? []),
        );

        /**
         * Map a JSX element name to a logical kind based on its tag and the
         * user's custom-component configuration. Mirrors jsx-a11y's element
         * classification — without this we miss every framework-specific image
         * component (next/image's <Image>, Chakra <Image>, MUI <Avatar>, etc.).
         */
        /**
         * Local names imported from a module whose specifier names an image component.
         *
         * `next/image` is the dominant image component in every Next.js app, and until now it
         * was invisible unless the consumer happened to configure `{ img: ['Image'] }` — a
         * default nobody sets, on the framework most likely to need it. Resolving the IMPORT
         * rather than trusting the local name means `import Pic from 'next/image'` is caught
         * too, while an unrelated `<Image>` from a charting library is not.
         */
        importedImageComponents = new Set<string>();
      },
      Program(node: TSESTree.Program) {
        importedImageComponents.clear();
        collectImageImports(node);
      },
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        const kind = classify(node);
        if (!kind || !checkedKinds.has(kind)) return;
        switch (kind) {
          case 'img':
            return checkImg(node);
          case 'object':
            return checkObject(node);
          case 'area':
            return checkArea(node);
          case 'inputImage':
            return checkInputImage(node);
        }
      },
    };
  },
});
