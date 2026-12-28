// Model of eslint-plugin-modernization/prefer-blob-reading-methods.
// Written from docs/rules/prefer-blob-reading-methods.md: Prefer `Blob#text()` and `Blob#arrayBuffer()` over `FileReader#readAsText()` and `#readAsArrayBuffer()`.
module prefer_blob_reading_methods {
  type Shape = ReadAsText | ReadAsArrayBuffer | ReadAsTextEncoding | ReadAsDataURL | BlobText | OptionalMember

  pure def reports(s: Shape): bool =
    Set(ReadAsText, ReadAsArrayBuffer).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ReadAsText, ReadAsArrayBuffer, ReadAsTextEncoding, ReadAsDataURL, BlobText, OptionalMember).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
