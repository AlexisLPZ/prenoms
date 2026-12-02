export const fmt = new Intl.NumberFormat('fr-FR');

/** « JEAN-PIERRE » → « Jean-Pierre », « ARC'HANTAEL » → « Arc'hantael ». */
export function displayName(name: string): string {
  return name
    .toLocaleLowerCase('fr')
    .replace(/(^|[-\s])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toLocaleUpperCase('fr'));
}
