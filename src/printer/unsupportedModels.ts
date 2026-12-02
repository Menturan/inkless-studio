/**
 * Cat printers known to need something these drivers can't do: wide (576-dot) or A4-style
 * heads. They answer the classic protocol, so without this list they would be detected and
 * print a garbled 384-dot strip. Matched by advertised-name prefix.
 */
const UNSUPPORTED_PREFIXES: readonly string[] = ['MX03', 'GT08', 'GT09', 'GT10', 'GW08', 'XW005'];

export function isUnsupportedModel(name: string | undefined): boolean {
  return name !== undefined && UNSUPPORTED_PREFIXES.some((prefix) => name.startsWith(prefix));
}
