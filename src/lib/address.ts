/** How many leading and trailing characters two addresses share (never counting one character twice). */
export function addressDiff(a: string, b: string): { prefix: number; suffix: number; same: boolean } {
  const max = Math.min(a.length, b.length);
  let prefix = 0;
  while (prefix < max && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < max - prefix && a[a.length - 1 - suffix] === b[b.length - 1 - suffix]) suffix++;
  return { prefix, suffix, same: a === b };
}
