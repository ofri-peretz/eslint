/** Compile a user-supplied naming `format`, failing with the rule's name when it is not a regex. */
export function compileFormat(rule: string, format: string): RegExp {
  try {
    return new RegExp(format);
  } catch (e) {
    throw new Error(
      `conventions/${rule}: invalid "format" regex ${JSON.stringify(format)}: ${(e as Error).message}`,
    );
  }
}
