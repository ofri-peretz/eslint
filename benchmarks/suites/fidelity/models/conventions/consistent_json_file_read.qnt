// Model of eslint-plugin-conventions/consistent-json-file-read.
// Written from docs/rules/consistent-json-file-read.md: Require one way of reading a JSON file: as a string (default) or as a buffer.
module consistent_json_file_read {
  type Shape = Buffer | Utf8 | Other | Plain

  pure def reports(s: Shape): bool =
    Set(Buffer).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Buffer, Utf8, Other, Plain).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
