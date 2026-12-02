import './style.css';
import { loadMeta, loadTop, type TopByYear } from './data.ts';
import { displayName, fmt } from './format.ts';
import { topN } from './ranking.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const yearInput = $<HTMLInputElement>('year');
const prev = $<HTMLButtonElement>('prev');
const next = $<HTMLButtonElement>('next');
const error = $<HTMLParagraphElement>('error');

let top: TopByYear = {};
let firstYear = 1900;
let lastYear = 2025;
let year = lastYear;

function renderList(sex: 'f' | 'm') {
  const list = $<HTMLOListElement>(`top-${sex}`);
  const ranked = topN(top[year]?.[sex] ?? []);
  const max = ranked[0]?.count ?? 1;
  list.replaceChildren(
    ...ranked.map(({ rank, name, count }) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `../evolution/?${new URLSearchParams({ p: name, s: sex })}`;
      a.style.setProperty('--w', `${(count / max) * 100}%`);
      a.innerHTML = `<span class="rank"></span><span class="name"></span><span class="count"></span>`;
      a.querySelector('.rank')!.textContent = String(rank);
      a.querySelector('.name')!.textContent = displayName(name);
      a.querySelector('.count')!.textContent = fmt.format(count);
      li.append(a);
      return li;
    }),
  );
}

function setYear(y: number) {
  year = Math.min(lastYear, Math.max(firstYear, Math.round(y)));
  yearInput.value = String(year);
  prev.disabled = year <= firstYear;
  next.disabled = year >= lastYear;
  renderList('f');
  renderList('m');
  history.replaceState(null, '', `?a=${year}`);
}

yearInput.addEventListener('change', () => {
  const y = Number(yearInput.value);
  if (Number.isFinite(y) && yearInput.value !== '') setYear(y);
  else yearInput.value = String(year);
});
yearInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') yearInput.blur();
});
prev.addEventListener('click', () => setYear(year - 1));
next.addEventListener('click', () => setYear(year + 1));

async function init() {
  const [meta, data] = await Promise.all([loadMeta(), loadTop()]);
  top = data;
  ({ firstYear, lastYear } = meta);
  yearInput.min = String(firstYear);
  yearInput.max = String(lastYear);
  const fromUrl = Number(new URLSearchParams(location.search).get('a'));
  setYear(fromUrl >= firstYear && fromUrl <= lastYear ? fromUrl : lastYear);
}

init().catch((err) => {
  console.error(err);
  error.textContent = 'Impossible de charger les données. Réessaie plus tard.';
  error.hidden = false;
});
