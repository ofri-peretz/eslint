// Model of eslint-plugin-reliability/no-duplicate-type-constituent.
// A union or intersection that lists the same member twice repeats itself:
// the later member is reported, whatever its position, the kind of member, or
// the spacing inside it. Not reported: distinct members, the same member in
// two different composites, and a member shared by a composite and the one
// nested inside it.
module no_duplicate_type_constituent {
  type Composite = Union | Intersection
  type Member = Keyword | Ref | Generic | ObjectLit | Literal | ArrayOf
  type Shape = Distinct | DupAdjacent | DupFar | DupTriple | DupSpaced | AcrossComposites | NestedShared
  type Place = Alias | Param | TypeArg

  pure def reports(s: Shape): bool =
    Set(DupAdjacent, DupFar, DupTriple, DupSpaced).contains(s)

  var composite: Composite
  var member: Member
  var shape: Shape
  var place: Place
  var verdict: bool

  action step = {
    nondet c = Set(Union, Intersection).oneOf()
    nondet m = Set(Keyword, Ref, Generic, ObjectLit, Literal, ArrayOf).oneOf()
    nondet s = Set(Distinct, DupAdjacent, DupFar, DupTriple, DupSpaced, AcrossComposites, NestedShared).oneOf()
    nondet p = Set(Alias, Param, TypeArg).oneOf()
    all { composite' = c, member' = m, shape' = s, place' = p, verdict' = reports(s) }
  }

  action init = step
}
