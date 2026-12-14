// Model of eslint-plugin-reliability/no-duplicate-set-entry.
// Written from docs/rules/no-duplicate-set-entry.md: `new Set([...])` (the global `Set`) whose
// array literal holds the same static value twice is reported. Values compare as a Set does
// (SameValueZero): `0` and `-0` are one entry, `NaN` equals `NaN`, a hole is `undefined`, a
// `const` and constant arithmetic are read through. The same reference path (`foo.bar`) twice is
// also reported. Not reported: object literals or calls (each is a new value), a shadowed `Set`,
// or `Set(...)` without `new`.
module no_duplicate_set_entry {
  type Entry = Letter | One | Zero | NegZero | NaNValue | Undef | Hole | Fresh | CallValue |
    Path | ConstOne | SumOne
  type Ctor = GlobalSet | ShadowedSet | NoNew

  pure def key(e: Entry): str =
    if (Set(One, ConstOne, SumOne).contains(e)) "one"
    else if (Set(Zero, NegZero).contains(e)) "zero"
    else if (Set(Undef, Hole).contains(e)) "undefined"
    else if (e == Letter) "letter"
    else if (e == NaNValue) "nan"
    else if (e == Path) "path"
    else ""

  pure def reports(a: Entry, b: Entry, c: Ctor): bool =
    c == GlobalSet and key(a) != "" and key(a) == key(b)

  var first: Entry
  var second: Entry
  var ctor: Ctor
  var verdict: bool

  action step = {
    nondet a = Set(Letter, One, Zero, NegZero, NaNValue, Undef, Hole, Fresh, CallValue, Path,
      ConstOne, SumOne).oneOf()
    nondet b = Set(Letter, One, Zero, NegZero, NaNValue, Undef, Hole, Fresh, CallValue, Path,
      ConstOne, SumOne).oneOf()
    nondet c = Set(GlobalSet, ShadowedSet, NoNew).oneOf()
    all { first' = a, second' = b, ctor' = c, verdict' = reports(a, b, c) }
  }

  action init = step
}
