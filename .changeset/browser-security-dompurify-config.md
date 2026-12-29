---
'eslint-plugin-browser-security': minor
---

`no-unsafe-dompurify-config` now also reports `SAFE_FOR_XML: false`, `<meta>` and `<link>` in `ADD_TAGS`/`ALLOWED_TAGS`, URL attributes in `ADD_URI_SAFE_ATTR` and an `ALLOWED_URI_REGEXP` that is not anchored with `^`, and follows purifiers called as `createDOMPurify(window).sanitize(...)`, assigned after declaration or destructured from an instance. New `strict` option (off by default) also reports form, style, SVG and MathML tags, `WHOLE_DOCUMENT: true` and `RETURN_TRUSTED_TYPE: false`. Expect new findings on upgrade.
