export type Ranked = { rank: number; name: string; count: number };

/**
 * Les `n` prénoms les plus donnés, du plus au moins fréquent.
 * Égalité : ordre alphabétique et même rang (1, 2, 2, 4…). On coupe à `n` même si
 * d'autres prénoms sont à égalité avec le dernier.
 */
export function topN(entries: Iterable<[string, number]>, n = 10): Ranked[] {
  const sorted = [...entries]
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))
    .slice(0, n);
  return sorted.map(([name, count], i) => {
    const firstSame = sorted.findIndex(([, c]) => c === count);
    return { rank: (firstSame === -1 ? i : firstSame) + 1, name, count };
  });
}
