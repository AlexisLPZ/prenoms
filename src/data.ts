import { bucketOf, normalize } from './normalize.ts';

export type Series = { m?: number[]; f?: number[] };
export type Meta = { firstYear: number; lastYear: number };
export type IndexEntry = { name: string; key: string; total: number };

const base = `${import.meta.env.BASE_URL}data/`;

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(base + file);
  if (!res.ok) throw new Error(`Chargement de ${file} impossible (${res.status})`);
  return res.json() as Promise<T>;
}

export const loadMeta = () => getJson<Meta>('meta.json');

export async function loadIndex(): Promise<IndexEntry[]> {
  const raw = await getJson<[string, number][]>('index.json');
  return raw.map(([name, total]) => ({ name, key: normalize(name), total }));
}

/** Prénoms dont la clé commence par la saisie, triés par popularité (l'index l'est déjà). */
export function search(index: IndexEntry[], query: string, limit = 10): IndexEntry[] {
  const q = normalize(query);
  if (!q) return [];
  const out: IndexEntry[] = [];
  for (const e of index) {
    if (e.key.startsWith(q)) {
      out.push(e);
      if (out.length === limit) break;
    }
  }
  return out;
}

const bucketCache = new Map<string, Promise<Record<string, Series>>>();

export async function loadSeries(name: string): Promise<Series | undefined> {
  const b = bucketOf(normalize(name));
  let p = bucketCache.get(b);
  if (!p) {
    p = getJson<Record<string, Series>>(`${b}.json`);
    bucketCache.set(b, p);
    p.catch(() => bucketCache.delete(b));
  }
  return (await p)[name];
}

export type TopByYear = Record<string, { f: [string, number][]; m: [string, number][] }>;

export const loadTop = () => getJson<TopByYear>('top.json');
