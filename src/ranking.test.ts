import { describe, expect, it } from 'vitest';
import { topN } from './ranking.ts';

describe('topN', () => {
  it('trie par nombre décroissant et limite à n', () => {
    const r = topN([['A', 5], ['B', 20], ['C', 10]], 2);
    expect(r).toEqual([
      { rank: 1, name: 'B', count: 20 },
      { rank: 2, name: 'C', count: 10 },
    ]);
  });

  it('classe les égalités par ordre alphabétique avec le même rang', () => {
    const r = topN([['ZOÉ', 10], ['ÉLISE', 10], ['ANNA', 30], ['LÉA', 5]]);
    expect(r.map((x) => [x.rank, x.name])).toEqual([
      [1, 'ANNA'],
      [2, 'ÉLISE'],
      [2, 'ZOÉ'],
      [4, 'LÉA'],
    ]);
  });

  it('coupe à n même en cas d’égalité sur la dernière place', () => {
    const r = topN([['A', 5], ['B', 5], ['C', 5]], 2);
    expect(r.map((x) => x.name)).toEqual(['A', 'B']);
  });

  it('ignore les effectifs nuls', () => {
    expect(topN([['A', 0]])).toEqual([]);
  });
});
