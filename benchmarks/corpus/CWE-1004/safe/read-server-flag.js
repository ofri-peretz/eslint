// State lives in localStorage-free server cookies; the page only reads a flag.
export function readFlag(flags) {
  return flags.theme === 'dark';
}
