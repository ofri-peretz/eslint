// import-next/prefer-module — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by import-next/prefer-module
import fs from 'node:fs';
export default fs;
