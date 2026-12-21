// Model of eslint-plugin-conventions/bool-param-default.
// An optional boolean parameter hides a third state; give it a default instead.
module bool_param_default {
  type Param = OptBool | OptBoolArrow | Defaulted | Required | OptString | OptUnion | Overload

  pure def reports(param: Param): bool =
    Set(OptBool, OptBoolArrow, OptUnion).contains(param)

  var param: Param
  var verdict: bool

  action step = {
    nondet x_param = Set(OptBool, OptBoolArrow, Defaulted, Required, OptString, OptUnion, Overload).oneOf()
    all { param' = x_param, verdict' = reports(x_param) }
  }

  action init = step
}
