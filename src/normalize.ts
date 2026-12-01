/**
 * Clé de recherche d'un prénom : minuscules, sans accents ni diacritiques.
 * « HÉLÈNE » → « helene », « ANAŸS » → « anays ». Les apostrophes et tirets sont conservés.
 */
export function normalize(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Nom du fichier de données qui contient ce prénom : première lettre de la clé, ou « autres ». */
export function bucketOf(key: string): string {
  const first = key.charAt(0);
  return /[a-z]/.test(first) ? first : 'autres';
}
