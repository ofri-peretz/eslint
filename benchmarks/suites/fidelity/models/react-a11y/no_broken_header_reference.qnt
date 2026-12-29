// Model of eslint-plugin-react-a11y/no-broken-header-reference.
// Every id in a cell's headers must be a <th> of the same table sharing a row or
// column with it. A missing id is unknowable when a <th> has a dynamic id; a <th>
// spread silences the table.
module no_broken_header_reference {
  type Ref = SameColumn | SameRow | Both | OtherHeader | Below | Unknown | OneUnknown | TdId | Outside | DynHeaders
  type Th = Static | DynamicId | Spread

  pure def reports(ref: Ref, th: Th): bool =
    and {
      th != Spread,
      or {
        Set(OtherHeader, Below).contains(ref),
        th == Static and Set(Unknown, OneUnknown, TdId, Outside).contains(ref),
      },
    }

  var ref: Ref
  var th: Th
  var verdict: bool

  action step = {
    nondet ref0 = Set(SameColumn, SameRow, Both, OtherHeader, Below, Unknown, OneUnknown, TdId, Outside, DynHeaders).oneOf()
    nondet th0 = Set(Static, DynamicId, Spread).oneOf()
    all { ref' = ref0, th' = th0, verdict' = reports(ref0, th0) }
  }

  action init = step
}
