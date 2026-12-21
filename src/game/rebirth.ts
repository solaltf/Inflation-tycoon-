// Écran de rebirth : trajectoire du joueur vs repères historiques / théoriques (src/data/historical/*.json).
// Pur affichage : on ne fait que lire l'historique du moteur et les repères sourcés (cours / graphique).

import eurozone from '../data/historical/eurozone.json';
import france1945 from '../data/historical/france1945.json';
import france1983 from '../data/historical/france1983.json';
import germany from '../data/historical/germany.json';
import japan from '../data/historical/japan.json';
import rome from '../data/historical/rome.json';
import uk from '../data/historical/uk.json';
import us from '../data/historical/us.json';
import type { GameState, LevelId, MonthRecord } from '../engine';
import { big, nf, pct } from './format';

interface HistPoint {
  date: string | null;
  label: string;
  value: unknown;
  source: string;
  ref: string;
}

const HIST: Record<LevelId, HistPoint[]> = {
  rome: rome.points,
  germany: germany.points,
  france1945: france1945.points,
  uk: uk.points,
  us: us.points,
  france1983: france1983.points,
  japan: japan.points,
  eurozone: eurozone.points,
} as Record<LevelId, HistPoint[]>;

export interface XY {
  x: number;
  y: number;
}
export interface Marker {
  kind: 'point' | 'hline' | 'vline';
  x?: number;
  y?: number;
  label: string;
  /** « graphique » = lecture sur une illustration (point creux) ; « cours » = chiffre écrit dans le cours. */
  source: string;
}
export interface RebirthChart {
  id: string;
  title: string;
  fmt: (v: number) => string;
  series: { label: string; points: XY[] }[];
  markers: Marker[];
}

/** « 1980-Q1 », « 1923-11 », « 1992 », « 301 » → année décimale ; les plages (« 1998/2004 ») prennent leur début. */
export function parseDate(date: string | null, yearAnchor: number): number | null {
  if (!date) return null;
  const start = date.split('/')[0] ?? date;
  let m = /^(\d+)-Q([1-4])$/.exec(start);
  if (m) return Number(m[1]) + (Number(m[2]) - 1) * 0.25 + 0.125;
  m = /^(\d+)-(\d{2})$/.exec(start);
  if (m) return Number(m[1]) + (Number(m[2]) - 1) / 12 + 1 / 24;
  m = /^(\d+)$/.exec(start);
  if (m) return Number(m[1]) + yearAnchor;
  return null;
}

const x = (r: MonthRecord): number => r.year + (r.month + 0.5) / 12;
const series = (h: MonthRecord[], get: (r: MonthRecord) => number): XY[] => h.map((r) => ({ x: x(r), y: get(r) }));

const num = (p: HistPoint): number | null => (typeof p.value === 'number' ? p.value : null);

function dots(level: LevelId, pred: (p: HistPoint) => boolean, label: (p: HistPoint, v: number) => string, anchor = 0.5, yMap: (v: number) => number = (v) => v): Marker[] {
  const out: Marker[] = [];
  for (const p of HIST[level]) {
    const v = num(p);
    const px = parseDate(p.date, anchor);
    if (!pred(p) || v === null || px === null) continue;
    out.push({ kind: 'point', x: px, y: yMap(v), label: label(p, v), source: p.source });
  }
  return out;
}

const pctFmt = (v: number): string => pct(v, 1);

export function rebirthCharts(g: GameState): RebirthChart[] {
  const h = g.history;
  const level = g.level;
  switch (level) {
    case 'rome': {
      const events = HIST.rome.filter((p) => p.label.startsWith('Édit') || p.label.startsWith('Réforme'));
      const markers: Marker[] = events.map((p) => ({
        kind: 'vline',
        x: parseDate(p.date, 0) ?? 301,
        label: p.label.startsWith('Édit') ? 'Dioclétien · 301' : 'Constantin · 306',
        source: p.source,
      }));
      return [{ id: 'conf', title: 'Confiance dans la monnaie', fmt: (v) => nf(v, 0), series: [{ label: 'Toi', points: series(h, (r) => r.ext['conf'] ?? 0) }], markers }];
    }
    case 'germany': {
      const base = 60; // repère ✅ 1 $ = 60 marks (1921) : base des repères, ils ne sont pas une série mensuelle.
      const markers: Marker[] = [
        ...dots('germany', (p) => p.label === '1 $ en marks' && parseDate(p.date, 0.5)! >= 1921, (p) => `1 $ · ${p.date ?? ''}`, 0.5, (v) => Math.log10(v / base)),
        { kind: 'vline', x: 1924 + 7.5 / 12, label: 'Reichsmark · août 1924', source: 'cours' },
      ];
      return [
        {
          id: 'prix',
          title: 'Hausse des prix (décades)',
          fmt: (v) => `×${big(Math.pow(10, v))}`,
          series: [{ label: 'Toi', points: series(h, (r) => r.logP / Math.LN10) }],
          markers,
        },
      ];
    }
    case 'france1945': {
      const theo = HIST.france1945.find((p) => p.label.startsWith('Hausse des prix'));
      const markers: Marker[] = [{ kind: 'hline', y: 0, label: 'Écart résorbé', source: 'cours' }];
      if (theo && num(theo) !== null) markers.push({ kind: 'hline', y: num(theo) as number, label: 'Keynes : +20 % si tout passe par les prix', source: theo.source });
      return [{ id: 'ecart', title: 'Écart D − O, part de O', fmt: pctFmt, series: [{ label: 'Toi', points: series(h, (r) => (r.ext['gapRatio'] ?? 0)) }], markers }];
    }
    case 'uk': {
      const markers: Marker[] = HIST.uk
        .filter((p) => p.label === 'Inflation moyenne (OCDE)' && num(p) !== null)
        .map((p) => ({ kind: 'hline', y: num(p) as number, label: `OCDE ${(p.date ?? '').replace('/', '-')} · ${pct(num(p) as number)}`, source: p.source }));
      return [{ id: 'pi', title: 'Inflation', fmt: pctFmt, series: [{ label: 'Toi', points: series(h, (r) => r.pi12) }], markers }];
    }
    case 'us': {
      return [
        {
          id: 'pi',
          title: 'Inflation',
          fmt: pctFmt,
          series: [{ label: 'Toi', points: series(h, (r) => r.pi12) }],
          markers: dots('us', (p) => p.label === 'Inflation', (p, v) => `${p.date?.replace('-', ' ')} · ${pct(v)}`),
        },
        {
          id: 'u',
          title: 'Chômage',
          fmt: pctFmt,
          series: [{ label: 'Toi', points: series(h, (r) => r.u) }],
          markers: dots('us', (p) => p.label === 'Chômage', (p, v) => `${p.date} · ${pct(v)}`),
        },
      ];
    }
    case 'france1983': {
      return [
        {
          id: 'pi',
          title: 'Inflation',
          fmt: pctFmt,
          series: [{ label: 'Toi', points: series(h, (r) => r.pi12) }],
          markers: dots('france1983', (p) => p.label.startsWith('Inflation'), (p, v) => `${p.date} · ${p.label.includes('<') ? '< ' : ''}${pct(v, 1)}`),
        },
        {
          id: 'B',
          title: 'Solde commercial (Mds€)',
          fmt: (v) => nf(v, 1),
          series: [{ label: 'Toi', points: series(h, (r) => r.ext['B'] ?? 0) }],
          markers: [
            ...dots('france1983', (p) => p.label.startsWith('Balance commerciale') && p.value !== null, (p, v) => `${p.date} · ${nf(v, 1)}`),
            { kind: 'hline', y: 0, label: 'Excédent dès 1993', source: 'graphique' },
          ],
        },
      ];
    }
    case 'japan': {
      return [
        {
          id: 'pi',
          title: 'Inflation',
          fmt: pctFmt,
          series: [{ label: 'Toi', points: series(h, (r) => r.pi12) }],
          markers: dots('japan', (p) => p.label.startsWith('Inflation'), (p, v) => `${p.date} · ${pct(v)}`),
        },
        {
          id: 'debt',
          title: 'Dette publique / PIB',
          fmt: (v) => pct(v, 0),
          series: [{ label: 'Toi', points: series(h, (r) => r.debt) }],
          markers: dots('japan', (p) => p.label === 'Dette publique', (p, v) => `${p.date} · ${pct(v, 0)}`),
        },
      ];
    }
    case 'eurozone': {
      const zone = dots('eurozone', (p) => p.label.startsWith('Inflation zone €') && (parseDate(p.date, 0.5) ?? 0) >= 2015, (p, v) => `${p.date} · ${pct(v)}`);
      return [
        {
          id: 'pi',
          title: 'Inflation (zone €)',
          fmt: pctFmt,
          series: [{ label: 'Toi', points: series(h, (r) => r.pi12) }],
          markers: [...zone, { kind: 'hline', y: 0.02, label: 'Cible BCE · 2 %', source: 'cours' }],
        },
      ];
    }
  }
}
