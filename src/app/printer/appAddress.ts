/** The full address of the app, for copying. */
export function appAddress(base: string, origin: string): string {
  return new URL(base, origin).href;
}

/** An address as shown to people: no scheme and no trailing slash. */
export function displayAddress(address: string): string {
  return address.replace(/^https?:\/\//, '').replace(/\/+$/, '');
}
