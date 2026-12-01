import './style.css';
import { NamesChart, type Sex } from './chart.ts';
import { loadIndex, loadMeta, loadSeries, search, type IndexEntry, type Series } from './data.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const input = $<HTMLInputElement>('q');
const list = $<HTMLUListElement>('suggestions');
const title = $<HTMLHeadingElement>('title');
const stats = $<HTMLDListElement>('stats');
const empty = $<HTMLParagraphElement>('empty');
const sexButtons = [...document.querySelectorAll<HTMLButtonElement>('.sex button')];

const fmt = new Intl.NumberFormat('fr-FR');
const sexLabel: Record<Sex, string> = { t: 'Les deux', f: 'Féminin', m: 'Masculin' };
const sexWord: Record<Sex, string> = { t: '', f: 'féminine ', m: 'masculine ' };

/** « JEAN-PIERRE » → « Jean-Pierre », « ARC'HANTAEL » → « Arc'hantael ». */
function displayName(name: string): string {
  return name.toLocaleLowerCase('fr').replace(/(^|[-\s])(\p{L})/gu, (_, sep, c) => sep + c.toLocaleUpperCase('fr'));
}

const state: {
  index: IndexEntry[];
  years: number[];
  name: string | null;
  series: Series | null;
  sex: Sex;
  suggestions: IndexEntry[];
  active: number;
} = { index: [], years: [], name: null, series: null, sex: 't', suggestions: [], active: -1 };

let chart: NamesChart;

// ---------- Suggestions ----------

function renderSuggestions() {
  const { suggestions, active } = state;
  list.replaceChildren();
  if (!input.value.trim()) return closeSuggestions();

  if (suggestions.length === 0) {
    const li = document.createElement('li');
    li.className = 'none';
    li.textContent = 'Prénom introuvable';
    list.append(li);
  }
  suggestions.forEach((s, i) => {
    const li = document.createElement('li');
    li.id = `opt-${i}`;
    li.role = 'option';
    li.setAttribute('aria-selected', String(i === active));
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = displayName(s.name);
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = `${fmt.format(s.total)} naissances`;
    li.append(name, count);
    // pointerdown plutôt que click : se déclenche avant le blur du champ.
    li.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      void select(s.name);
    });
    list.append(li);
  });
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  if (active >= 0) {
    input.setAttribute('aria-activedescendant', `opt-${active}`);
    document.getElementById(`opt-${active}`)?.scrollIntoView({ block: 'nearest' });
  } else {
    input.removeAttribute('aria-activedescendant');
  }
}

function closeSuggestions() {
  list.hidden = true;
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
}

input.addEventListener('input', () => {
  state.suggestions = search(state.index, input.value);
  state.active = -1;
  renderSuggestions();
});

input.addEventListener('focus', () => {
  if (input.value.trim() && state.name === null) renderSuggestions();
});

input.addEventListener('blur', closeSuggestions);

input.addEventListener('keydown', (e) => {
  const n = state.suggestions.length;
  if (e.key === 'ArrowDown' && n) {
    e.preventDefault();
    state.active = (state.active + 1) % n;
    renderSuggestions();
  } else if (e.key === 'ArrowUp' && n) {
    e.preventDefault();
    state.active = (state.active - 1 + n) % n;
    renderSuggestions();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const pick = state.suggestions[Math.max(state.active, 0)];
    if (pick) void select(pick.name);
  } else if (e.key === 'Escape') {
    closeSuggestions();
  }
});

// ---------- Sélection et affichage ----------

async function select(name: string) {
  closeSuggestions();
  input.value = displayName(name);
  input.blur();
  state.name = name;
  state.series = null;
  title.textContent = displayName(name);
  try {
    state.series = (await loadSeries(name)) ?? null;
  } catch (err) {
    console.error(err);
  }
  if (state.name !== name) return; // une autre sélection est arrivée entre-temps
  render();
  updateUrl();
}

function valuesFor(series: Series, sex: Sex): number[] {
  const zeros = state.years.map(() => 0);
  const m = series.m ?? zeros;
  const f = series.f ?? zeros;
  if (sex === 'm') return m;
  if (sex === 'f') return f;
  return m.map((v, i) => v + f[i]!);
}

function render() {
  for (const b of sexButtons) b.setAttribute('aria-checked', String(b.dataset.sex === state.sex));

  const { name, series, sex, years } = state;
  if (!name || !series) {
    title.textContent = name ? displayName(name) : '';
    stats.hidden = true;
    empty.textContent = name ? 'Données indisponibles pour ce prénom.' : 'Tape un prénom pour voir son évolution.';
    empty.hidden = false;
    chart.show(years.map(() => 0), sex, '');
    return;
  }

  const values = valuesFor(series, sex);
  const total = values.reduce((s, v) => s + v, 0);
  const label = displayName(name);
  title.textContent = sex === 't' ? label : `${label} · ${sexLabel[sex]}`;
  chart.show(values, sex, label);

  if (total === 0) {
    stats.hidden = true;
    empty.textContent = `Aucune naissance ${sexWord[sex]}enregistrée pour ${label}.`;
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  let peak = 0;
  values.forEach((v, i) => {
    if (v > values[peak]!) peak = i;
  });
  const lastYear = years[years.length - 1]!;
  $('s-total').textContent = fmt.format(total);
  $('s-peak').innerHTML = `${years[peak]}<small>${fmt.format(values[peak]!)} naissances</small>`;
  $('s-last').innerHTML = `${fmt.format(values[values.length - 1]!)}<small>en ${lastYear}</small>`;
  stats.hidden = false;
}

for (const b of sexButtons) {
  b.addEventListener('click', () => {
    state.sex = b.dataset.sex as Sex;
    render();
    updateUrl();
  });
}

// ---------- URL (?p=LÉO&s=m) ----------

function updateUrl() {
  const params = new URLSearchParams();
  if (state.name) params.set('p', state.name);
  if (state.sex !== 't') params.set('s', state.sex);
  const qs = params.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

function readUrl(): { name: string | null; sex: Sex } {
  const params = new URLSearchParams(location.search);
  const s = params.get('s');
  return {
    name: params.get('p')?.toLocaleUpperCase('fr') ?? null,
    sex: s === 'm' || s === 'f' ? s : 't',
  };
}

// ---------- Démarrage ----------

async function init() {
  const [meta, index] = await Promise.all([loadMeta(), loadIndex()]);
  state.index = index;
  state.years = Array.from({ length: meta.lastYear - meta.firstYear + 1 }, (_, i) => meta.firstYear + i);
  $('subtitle').textContent = `Naissances par année, de ${meta.firstYear} à ${meta.lastYear}`;

  chart = new NamesChart($<HTMLCanvasElement>('chart'), state.years);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    chart.applyTheme();
    render();
  });

  const fromUrl = readUrl();
  state.sex = fromUrl.sex;
  if (fromUrl.name && index.some((e) => e.name === fromUrl.name)) {
    await select(fromUrl.name);
  } else {
    render();
  }
}

init().catch((err) => {
  console.error(err);
  empty.textContent = 'Impossible de charger les données. Réessaie plus tard.';
  empty.hidden = false;
});
