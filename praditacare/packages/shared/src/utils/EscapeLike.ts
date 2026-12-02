/**
 * Escape karakter wildcard LIKE (% dan _) serta backslash agar kata kunci pencarian dicari apa adanya.
 * Prisma `contains` pada MySQL/MariaDB tidak melakukan ini sendiri; escape default MySQL adalah backslash.
 */
export function EscapeLike(keyword: string): string {
  return keyword.replace(/[\\%_]/g, (char) => `\\${char}`);
}
