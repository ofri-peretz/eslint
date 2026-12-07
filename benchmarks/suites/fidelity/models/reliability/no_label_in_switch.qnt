// Model of eslint-plugin-reliability/no-label-in-switch.
// A label directly in a switch case is a dropped case keyword. Reported: a label in
// a case, first in a case and in default. Not reported: a labelled loop outside the switch, a label
// in a block inside a case, plain cases.
module no_label_in_switch {
  type Shape = InCase | FirstInCase | InDefault | Outside | InBlock | Plain

  pure def reports(s: Shape): bool = Set(InCase, FirstInCase, InDefault).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(InCase, FirstInCase, InDefault, Outside, InBlock, Plain).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
