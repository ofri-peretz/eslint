// import-next/import-style — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by import-next/import-style
import { inspect } from 'util';
export const show = inspect;
