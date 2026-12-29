// Model of eslint-plugin-react-features/no-set-state-to-current-value.
// setValue(value) for a useState pair does nothing. useReducer, custom hooks,
// updaters, copies and anything that is not React's useState are not tracked.
module no_set_state_to_current_value {
  type Hook = Named | Namespace | Reducer | Custom | OwnUseState
  type Arg = State | Next | Identity | Copy | PlusOne | ShadowingParam

  pure def reports(hook: Hook, arg: Arg): bool =
    Set(Named, Namespace).contains(hook) and arg == State

  var hook: Hook
  var arg: Arg
  var verdict: bool

  action step = {
    nondet hook0 = Set(Named, Namespace, Reducer, Custom, OwnUseState).oneOf()
    nondet arg0 = Set(State, Next, Identity, Copy, PlusOne, ShadowingParam).oneOf()
    all { hook' = hook0, arg' = arg0, verdict' = reports(hook0, arg0) }
  }

  action init = step
}
