/**
 * Transforme le CSV national de l'INSEE en petits fichiers JSON servis au navigateur.
 *
 * Usage : npm run prepare-data [-- chemin/vers/prenoms-AAAA-nat.csv]
 *
 * Produit dans public/data/ :
 *  - index.json        : [[prénom, total], ...] trié par total décroissant
 *  - <lettre>.json     : { "LÉO": { "m": [...], "f": [...] }, ... } — une valeur par année
 *  - meta.json         : { "firstYear": 1900, "lastYear": 2025 }
 *  - top.json          : { "1900": { "f": [[prénom, nombre], ...], "m": [...] }, ... } — top 10 par année
 */
import { createReadStream } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { bucketOf, normalize } from '../src/normalize.ts';
import { topN } from '../src/ranking.ts';

const csvPath = process.argv[2] ?? 'prenoms-2025-nat.csv';
const outDir = 'public/data';

type Row = { sex: 'm' | 'f'; name: string; year: number; count: number };

async function* readRows(path: string): AsyncGenerator<Row> {
  const lines = createInterface({ input: createReadStream(path, 'utf8'), crlfDelay: Infinity });
  let header: string[] | null = null;
  for await (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const cols = line.split(';');
    if (!header) {
      header = cols.map((c) => c.toLowerCase());
      continue;
    }
    const get = (...names: string[]) => cols[header!.findIndex((h) => names.includes(h))];
    const sexe = get('sexe');
    const name = get('prenom', 'preusuel');
    const period = get('periode', 'annais');
    const value = get('valeur', 'nombre');

    // Filtre défensif : agrégats « _PRENOMS_RARES » et années inconnues « XXXX » des anciens formats.
    if (!name || name.startsWith('_') || !/^\d{4}$/.test(period ?? '')) continue;
    if (sexe !== '1' && sexe !== '2') continue;

    yield { sex: sexe === '1' ? 'm' : 'f', name, year: Number(period), count: Number(value) };
  }
}

async function main() {
  const rows: Row[] = [];
  let firstYear = Infinity;
  let lastYear = -Infinity;
  for await (const row of readRows(csvPath)) {
    rows.push(row);
    firstYear = Math.min(firstYear, row.year);
    lastYear = Math.max(lastYear, row.year);
  }
  const span = lastYear - firstYear + 1;

  // prénom → { m?: number[], f?: number[] }
  const series = new Map<string, { m?: number[]; f?: number[] }>();
  for (const { sex, name, year, count } of rows) {
    let entry = series.get(name);
    if (!entry) series.set(name, (entry = {}));
    const arr = (entry[sex] ??= new Array<number>(span).fill(0));
    arr[year - firstYear] += count;
  }

  const sum = (a?: number[]) => (a ? a.reduce((s, v) => s + v, 0) : 0);
  const index: [string, number][] = [];
  const buckets = new Map<string, Record<string, { m?: number[]; f?: number[] }>>();
  for (const [name, entry] of series) {
    index.push([name, sum(entry.m) + sum(entry.f)]);
    const b = bucketOf(normalize(name));
    if (!buckets.has(b)) buckets.set(b, {});
    buckets.get(b)![name] = entry;
  }
  index.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'));

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const sizes: [string, number, number][] = [];
  const write = async (file: string, data: unknown) => {
    const json = JSON.stringify(data);
    await writeFile(join(outDir, file), json);
    sizes.push([file, json.length, gzipSync(json).length]);
  };

  await write('meta.json', { firstYear, lastYear });
  await write('index.json', index);

  const top: Record<string, Record<'f' | 'm', [string, number][]>> = {};
  for (let i = 0; i < span; i++) {
    const at = (sex: 'm' | 'f') =>
      topN([...series].map(([name, e]): [string, number] => [name, e[sex]?.[i] ?? 0])).map(
        (r): [string, number] => [r.name, r.count],
      );
    top[firstYear + i] = { f: at('f'), m: at('m') };
  }
  await write('top.json', top);
  for (const [b, data] of [...buckets].sort()) await write(`${b}.json`, data);

  const kb = (n: number) => `${(n / 1024).toFixed(0)} Ko`;
  console.log(`${rows.length} lignes, ${series.size} prénoms, années ${firstYear}–${lastYear}`);
  for (const [f, raw, gz] of sizes) console.log(`  ${f.padEnd(12)} ${kb(raw).padStart(8)}  (gzip ${kb(gz)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
