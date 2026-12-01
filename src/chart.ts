import {
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Filler);

export type Sex = 'm' | 'f' | 't';

const fmt = new Intl.NumberFormat('fr-FR');

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const colorVar: Record<Sex, string> = { m: '--c-m', f: '--c-f', t: '--c-t' };

export class NamesChart {
  private chart: Chart<'line', number[], string>;

  constructor(canvas: HTMLCanvasElement, years: number[]) {
    this.chart = new Chart(canvas, {
      type: 'line',
      data: { labels: years.map(String), datasets: [{ data: [], label: '' }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 250 },
        interaction: { mode: 'index', intersect: false },
        elements: {
          point: { radius: 0, hoverRadius: 4, hitRadius: 6 },
          line: { borderWidth: 2, tension: 0.2, fill: 'origin' },
        },
        scales: {
          x: { ticks: { maxRotation: 0, autoSkipPadding: 16 }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { callback: (v) => fmt.format(Number(v)) } },
        },
        plugins: {
          tooltip: {
            displayColors: false,
            callbacks: {
              title: (items) => items[0]?.label ?? '',
              label: (item) => `${fmt.format(item.parsed.y ?? 0)} naissances`,
            },
          },
        },
      },
    });
    this.applyTheme();
  }

  /** Relit les couleurs CSS (clair/sombre). */
  applyTheme() {
    const text = cssVar('--muted');
    const grid = cssVar('--grid');
    const scales = this.chart.options.scales!;
    for (const axis of [scales.x!, scales.y!]) {
      axis.ticks!.color = text;
      axis.grid!.color = grid;
      axis.border = { color: grid };
    }
    this.chart.update('none');
  }

  show(values: number[], sex: Sex, label: string) {
    const color = cssVar(colorVar[sex]);
    const ds = this.chart.data.datasets[0]!;
    ds.data = values;
    ds.label = label;
    ds.borderColor = color;
    ds.backgroundColor = color + '22';
    ds.pointHoverBackgroundColor = color;
    this.chart.update();
  }
}
