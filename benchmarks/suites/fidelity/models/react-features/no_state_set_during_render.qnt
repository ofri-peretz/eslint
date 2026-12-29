// Model of eslint-plugin-react-features/no-state-set-during-render.
// A one-argument useState setter called directly in the declaring component's body
// with no if around it loops. A ternary or && is not a condition. Silent:
// handlers, effects, non-component functions, useState() with no initial value,
// useReducer.
module no_state_set_during_render {
  type Site = Body | ArrowBody | AfterEarlyReturn | Ternary | And | IfBlock | Handler | Effect | Lowercase
  type Hook = Named | Namespace | NoInitial | Reducer | OwnUseState

  pure def reports(site: Site, hook: Hook): bool =
    and {
      Set(Body, ArrowBody, AfterEarlyReturn, Ternary, And).contains(site),
      Set(Named, Namespace).contains(hook),
    }

  var site: Site
  var hook: Hook
  var verdict: bool

  action step = {
    nondet site0 = Set(Body, ArrowBody, AfterEarlyReturn, Ternary, And, IfBlock, Handler, Effect, Lowercase).oneOf()
    nondet hook0 = Set(Named, Namespace, NoInitial, Reducer, OwnUseState).oneOf()
    all { site' = site0, hook' = hook0, verdict' = reports(site0, hook0) }
  }

  action init = step
}
