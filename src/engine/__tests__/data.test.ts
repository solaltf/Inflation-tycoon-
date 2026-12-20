// Données historiques (src/data/historical/*.json) : chaque repère porte une source (cours / graphique) et une référence.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getLevel, LEVEL_ORDER } from '../levels/index';

const DIR = join(__dirname, '..', '..', 'data', 'historical');

interface Point {
  date: string | null;
  label: string;
  source: string;
  ref: string;
}

describe('repères historiques', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));

  it('un fichier par niveau (historicalRef)', () => {
    for (const id of LEVEL_ORDER) expect(files).toContain(`${getLevel(id).historicalRef}.json`);
  });

  it.each(files)('%s : source « cours » ou « graphique » et référence de section sur chaque point', (f) => {
    const data = JSON.parse(readFileSync(join(DIR, f), 'utf8')) as { points: Point[] };
    expect(data.points.length).toBeGreaterThan(0);
    for (const p of data.points) {
      // Un chiffre ⚙️ (calibrage) n'a rien à faire dans les repères historiques.
      expect(['cours', 'graphique']).toContain(p.source);
      expect(p.ref).toMatch(/cours-(inflation|phillips)/);
      expect(p.label.length).toBeGreaterThan(0);
    }
  });
});
