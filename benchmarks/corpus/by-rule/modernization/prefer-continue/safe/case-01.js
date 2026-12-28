// modernization/prefer-continue — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-continue
for (const x of xs) {
  if (!x.ok) continue;
  a(x);
  b(x);
}
