---
'eslint-plugin-reliability': minor
---

feat: replaceable callback names

`no-callback-in-promise` and `prefer-await-to-callbacks` take `callbackNames`, and `prefer-await-to-callbacks` also takes `errorNames`. `no-callback-in-promise` takes `middlewareNextNames` for the names allowed in `.catch(next)`. Each replaces the default list; the defaults are unchanged.
