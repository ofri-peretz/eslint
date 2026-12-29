// Model of eslint-plugin-react-features/no-debounce-in-render.
// lodash / underscore debounce or throttle built in a component body, custom hook
// or class render gets a new timer each render. useMemo, useCallback, a useRef
// initialiser and lazy ref initialisation keep one. A local debounce is unknown.
module no_debounce_in_render {
  type Site = Component | Arrow | Hook | ClassRender | Module | Helper
  type Lib = Sub | Named | EsNamed | Member | Underscore | Required | Local
  type Wrap = Bare | Memo | Callback | RefInit | LazyRef | Unguarded

  pure def reports(site: Site, lib: Lib, wrap: Wrap): bool =
    and {
      Set(Component, Arrow, Hook, ClassRender).contains(site),
      lib != Local,
      Set(Bare, Unguarded).contains(wrap),
    }

  var site: Site
  var lib: Lib
  var wrap: Wrap
  var verdict: bool

  action step = {
    nondet site0 = Set(Component, Arrow, Hook, ClassRender, Module, Helper).oneOf()
    nondet lib0 = Set(Sub, Named, EsNamed, Member, Underscore, Required, Local).oneOf()
    nondet wrap0 = Set(Bare, Memo, Callback, RefInit, LazyRef, Unguarded).oneOf()
    all { site' = site0, lib' = lib0, wrap' = wrap0, verdict' = reports(site0, lib0, wrap0) }
  }

  action init = step
}
