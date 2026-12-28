/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

// @vocabulary multi-word CSS properties, from the `CSSStyleProperties` of TypeScript's lib.dom
const PROPERTIES = new Set(
  `accent-color align-content align-items align-self alignment-baseline anchor-name anchor-scope
animation-composition animation-delay animation-direction animation-duration animation-fill-mode
animation-iteration-count animation-name animation-play-state animation-range animation-range-end
animation-range-start animation-timeline animation-timing-function aspect-ratio backdrop-filter
backface-visibility background-attachment background-blend-mode background-clip background-color
background-image background-origin background-position background-position-x background-position-y
background-repeat background-size baseline-shift baseline-source block-size border-block border-block-color
border-block-end border-block-end-color border-block-end-style border-block-end-width border-block-start
border-block-start-color border-block-start-style border-block-start-width border-block-style
border-block-width border-bottom border-bottom-color border-bottom-left-radius border-bottom-right-radius
border-bottom-style border-bottom-width border-collapse border-color border-end-end-radius
border-end-start-radius border-image border-image-outset border-image-repeat border-image-slice
border-image-source border-image-width border-inline border-inline-color border-inline-end
border-inline-end-color border-inline-end-style border-inline-end-width border-inline-start
border-inline-start-color border-inline-start-style border-inline-start-width border-inline-style
border-inline-width border-left border-left-color border-left-style border-left-width border-radius
border-right border-right-color border-right-style border-right-width border-spacing border-start-end-radius
border-start-start-radius border-style border-top border-top-color border-top-left-radius
border-top-right-radius border-top-style border-top-width border-width box-decoration-break box-shadow
box-sizing break-after break-before break-inside caption-side caret-color clip-path clip-rule
color-interpolation color-interpolation-filters color-scheme column-count column-fill column-gap column-rule
column-rule-color column-rule-style column-rule-width column-span column-width contain-intrinsic-block-size
contain-intrinsic-height contain-intrinsic-inline-size contain-intrinsic-size contain-intrinsic-width
container-name container-type content-visibility counter-increment counter-reset counter-set dominant-baseline
dynamic-range-limit empty-cells field-sizing fill-opacity fill-rule flex-basis flex-direction flex-flow
flex-grow flex-shrink flex-wrap flood-color flood-opacity font-family font-feature-settings font-kerning
font-language-override font-optical-sizing font-palette font-size font-size-adjust font-stretch font-style
font-synthesis font-synthesis-small-caps font-synthesis-style font-synthesis-weight font-variant
font-variant-alternates font-variant-caps font-variant-east-asian font-variant-emoji font-variant-ligatures
font-variant-numeric font-variant-position font-variation-settings font-weight forced-color-adjust grid-area
grid-auto-columns grid-auto-flow grid-auto-rows grid-column grid-column-end grid-column-gap grid-column-start
grid-gap grid-row grid-row-end grid-row-gap grid-row-start grid-template grid-template-areas
grid-template-columns grid-template-rows hyphenate-character hyphenate-limit-chars image-orientation
image-rendering inline-size inset-block inset-block-end inset-block-start inset-inline inset-inline-end
inset-inline-start justify-content justify-items justify-self letter-spacing lighting-color line-break
line-height list-style list-style-image list-style-position list-style-type margin-block margin-block-end
margin-block-start margin-bottom margin-inline margin-inline-end margin-inline-start margin-left margin-right
margin-top marker-end marker-mid marker-start mask-clip mask-composite mask-image mask-mode mask-origin
mask-position mask-repeat mask-size mask-type math-depth math-shift math-style max-block-size max-height
max-inline-size max-width min-block-size min-height min-inline-size min-width mix-blend-mode object-fit
object-position offset-anchor offset-distance offset-path offset-position offset-rotate outline-color
outline-offset outline-style outline-width overflow-anchor overflow-block overflow-clip-margin overflow-inline
overflow-wrap overflow-x overflow-y overscroll-behavior overscroll-behavior-block overscroll-behavior-inline
overscroll-behavior-x overscroll-behavior-y padding-block padding-block-end padding-block-start padding-bottom
padding-inline padding-inline-end padding-inline-start padding-left padding-right padding-top page-break-after
page-break-before page-break-inside paint-order perspective-origin place-content place-items place-self
pointer-events position-anchor position-area position-try position-try-fallbacks position-try-order
position-visibility print-color-adjust row-gap ruby-align ruby-position scroll-behavior scroll-margin
scroll-margin-block scroll-margin-block-end scroll-margin-block-start scroll-margin-bottom
scroll-margin-inline scroll-margin-inline-end scroll-margin-inline-start scroll-margin-left
scroll-margin-right scroll-margin-top scroll-padding scroll-padding-block scroll-padding-block-end
scroll-padding-block-start scroll-padding-bottom scroll-padding-inline scroll-padding-inline-end
scroll-padding-inline-start scroll-padding-left scroll-padding-right scroll-padding-top scroll-snap-align
scroll-snap-stop scroll-snap-type scroll-timeline scroll-timeline-axis scroll-timeline-name scrollbar-color
scrollbar-gutter scrollbar-width shape-image-threshold shape-margin shape-outside shape-rendering stop-color
stop-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit
stroke-opacity stroke-width tab-size table-layout text-align text-align-last text-anchor text-autospace
text-box text-box-edge text-box-trim text-combine-upright text-decoration text-decoration-color
text-decoration-line text-decoration-skip-ink text-decoration-style text-decoration-thickness text-emphasis
text-emphasis-color text-emphasis-position text-emphasis-style text-indent text-justify text-orientation
text-overflow text-rendering text-shadow text-transform text-underline-offset text-underline-position
text-wrap text-wrap-mode text-wrap-style timeline-scope touch-action transform-box transform-origin
transform-style transition-behavior transition-delay transition-duration transition-property
transition-timing-function unicode-bidi user-select vector-effect vertical-align view-timeline
view-timeline-axis view-timeline-inset view-timeline-name view-transition-class view-transition-name
-webkit-align-content -webkit-align-items -webkit-align-self -webkit-animation -webkit-animation-delay
-webkit-animation-direction -webkit-animation-duration -webkit-animation-fill-mode
-webkit-animation-iteration-count -webkit-animation-name -webkit-animation-play-state
-webkit-animation-timing-function -webkit-appearance -webkit-backface-visibility -webkit-background-clip
-webkit-background-origin -webkit-background-size -webkit-border-bottom-left-radius
-webkit-border-bottom-right-radius -webkit-border-radius -webkit-border-top-left-radius
-webkit-border-top-right-radius -webkit-box-align -webkit-box-flex -webkit-box-ordinal-group
-webkit-box-orient -webkit-box-pack -webkit-box-shadow -webkit-box-sizing -webkit-filter -webkit-flex
-webkit-flex-basis -webkit-flex-direction -webkit-flex-flow -webkit-flex-grow -webkit-flex-shrink
-webkit-flex-wrap -webkit-justify-content -webkit-line-clamp -webkit-mask -webkit-mask-box-image
-webkit-mask-box-image-outset -webkit-mask-box-image-repeat -webkit-mask-box-image-slice
-webkit-mask-box-image-source -webkit-mask-box-image-width -webkit-mask-clip -webkit-mask-composite
-webkit-mask-image -webkit-mask-origin -webkit-mask-position -webkit-mask-repeat -webkit-mask-size
-webkit-order -webkit-perspective -webkit-perspective-origin -webkit-text-fill-color -webkit-text-size-adjust
-webkit-text-stroke -webkit-text-stroke-color -webkit-text-stroke-width -webkit-transform
-webkit-transform-origin -webkit-transform-style -webkit-transition -webkit-transition-delay
-webkit-transition-duration -webkit-transition-property -webkit-transition-timing-function -webkit-user-select
white-space white-space-collapse will-change word-break word-spacing word-wrap writing-mode z-index`.split(
    /\s+/,
  ),
);

/** A property written the `element.style` way, which `setProperty()` does not accept. */
export function isCssProperty(name: string): boolean {
  if (name === 'cssFloat') return true;
  if (!/^[a-z]+(?:[A-Z][a-z]*)+$/i.test(name) || !/[a-z][A-Z]/.test(name))
    return false;
  const kebab = name
    .replace(/^[A-Z]/, (c) => c.toLowerCase())
    .replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  if (kebab.startsWith('webkit-')) return PROPERTIES.has(`-${kebab}`);
  // Firefox, IE and Opera prefixed an otherwise standard property.
  return (
    PROPERTIES.has(kebab) || /^(moz|ms|o)-[a-z]+$/.test(kebab.toLowerCase())
  );
}
