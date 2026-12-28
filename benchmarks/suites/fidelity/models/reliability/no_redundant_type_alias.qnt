// Model of eslint-plugin-reliability/no-redundant-type-alias.
// A type alias whose whole body is a primitive keyword, or a bare reference to
// another `type` alias declared in the file, only renames something that already
// has a name. Not reported: an alias of an interface, class, enum, import,
// undeclared or qualified name, a generic instantiation, or any composite type.
module no_redundant_type_alias {
  type Body = Keyword | AliasBefore | AliasAfter | Interface | Class | Enum | Imported | Undeclared | Qualified | GenericInstance | ObjectLiteral | Union

  pure def reports(b: Body): bool = Set(Keyword, AliasBefore, AliasAfter).contains(b)

  var body: Body
  var verdict: bool

  action step = {
    nondet b = Set(Keyword, AliasBefore, AliasAfter, Interface, Class, Enum, Imported, Undeclared, Qualified, GenericInstance, ObjectLiteral, Union).oneOf()
    all { body' = b, verdict' = reports(b) }
  }

  action init = step
}
