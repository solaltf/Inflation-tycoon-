// Scène 3D : tests des parties pures (Node, sans WebGL) — mapping indicateurs → effets, thèmes, ville déterministe.

import { describe, expect, it } from 'vitest';
import { advance, applyAction, createGame, LEVEL_ORDER } from '../../engine';
import type { GameState, LevelId } from '../../engine';
import { buildCity, emptyOut } from '../city';
import { CUE, sceneCuesOf } from '../mappings';
import { THEMES, THEME_OF_LEVEL, themeFor } from '../themes/index';

function run(level: LevelId, months: number, levers: Record<string, number> = {}, stop?: (s: GameState) => boolean): GameState {
  let s = createGame(level);
  for (const [k, v] of Object.entries(levers)) s = applyAction(s, { type: 'setLever', lever: k, value: v });
  for (let m = 0; m < months && s.outcome.status === 'playing'; m++) {
    if (s.quizTrigger) s = applyAction(s, { type: 'answerQuiz', correct: true });
    s = advance(s);
    if (stop?.(s)) break;
  }
  return s;
}

describe('mapping indicateurs → effets (lecture seule)', () => {
  it.each(LEVEL_ORDER)('%s : indices finis, badge prix non vide, état du moteur intact', (id) => {
    const s = run(id, 6);
    const before = JSON.stringify(s);
    const c = sceneCuesOf(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(Number.isFinite(c.heat)).toBe(true);
    expect(c.heat).toBeGreaterThanOrEqual(0);
    expect(c.heat).toBeLessThanOrEqual(1);
    expect(c.price.length).toBeGreaterThan(0);
    expect(c.price).not.toMatch(/NaN|Infinity/);
  });

  it('Rome : l’édit du maximum affiche le panneau ; pas de spirale prix-salaires', () => {
    const s = run('rome', 3, { priceFreeze: 1 });
    const c = sceneCuesOf(s);
    expect(c.edict).toBe(true);
    expect(c.wageClaims).toBe(false);
    expect(c.spiral).toBe(0);
    expect(sceneCuesOf(run('rome', 3)).edict).toBe(false);
  });

  it('N4 : les tracteurs bloquent la rue dès l’événement, puis repartent', () => {
    const s = run('us', 24, { policyRate: 0.2 }, (x) => x.eventsQueue.some((e) => e.code === 'tracteurs'));
    expect(s.eventsQueue.some((e) => e.code === 'tracteurs')).toBe(true);
    expect(sceneCuesOf(s).tractors).toBe(true);
    let later = s;
    for (let m = 0; m < CUE.tractorStay + 1; m++) {
      if (later.quizTrigger) later = applyAction(later, { type: 'answerQuiz', correct: true });
      later = applyAction(later, { type: 'setLever', lever: 'policyRate', value: 0.08 });
      later = advance(later);
    }
    expect(sceneCuesOf(later).tractors).toBe(false);
    expect(sceneCuesOf(createGame('us')).tractors).toBe(false);
  });

  it('Allemagne : « la monnaie brûle les doigts » suit la vitesse de circulation', () => {
    const s0 = createGame('germany');
    expect(sceneCuesOf(s0).burning).toBe(s0.visualSignals.velocitySpeed >= CUE.burning);
    const s = run('germany', 30);
    expect(sceneCuesOf(s).burning).toBe(s.visualSignals.velocitySpeed >= CUE.burning);
  });
});

describe('indices propres aux époques (4B)', () => {
  const withExt = (s: GameState, ext: Record<string, number>): GameState => ({ ...s, ext: { ...s.ext, ...ext } });

  it('N2 : la reconstruction suit la capacité O (0 au départ, 1 quand O a remonté)', () => {
    const s0 = createGame('france1945');
    const o0 = s0.ext['O'] ?? 0;
    expect(sceneCuesOf(s0).rebuild).toBe(0);
    expect(sceneCuesOf(withExt(s0, { O: o0 * (CUE.rebuildFrom + 0.5 * (CUE.rebuildTo - CUE.rebuildFrom)) })).rebuild).toBeCloseTo(0.5, 5);
    expect(sceneCuesOf(withExt(s0, { O: o0 * CUE.rebuildTo * 1.1 })).rebuild).toBe(1);
    expect(sceneCuesOf(withExt(s0, { O: o0 * CUE.rebuildTo * 1.1 })).build).toBe(1);
  });

  it('N3 : la foule revendicative exige chômage bas ET spirale de salaires', () => {
    const s0 = createGame('uk');
    expect(sceneCuesOf(s0).claims).toBe(0);
    const lowU = { ...s0, macro: { ...s0.macro, u: s0.macro.uStar - 0.05 }, visualSignals: { ...s0.visualSignals, marczewskiLoopIntensity: 1 } };
    expect(sceneCuesOf(lowU).claims).toBe(1);
    const noLoop = { ...lowU, visualSignals: { ...lowU.visualSignals, marczewskiLoopIntensity: 0 } };
    expect(sceneCuesOf(noLoop).claims).toBe(0);
  });

  it('N5 : portiques actifs et cargos chargés seulement si B ≥ 0', () => {
    const s0 = createGame('france1983');
    const deficit = sceneCuesOf(withExt(s0, { B: CUE.tradeLow }));
    const surplus = sceneCuesOf(withExt(s0, { B: CUE.tradeHigh }));
    expect(deficit.loaded).toBe(false);
    expect(surplus.loaded).toBe(true);
    expect(deficit.pace).toBeLessThan(0.2);
    expect(surplus.pace).toBe(1);
    expect(sceneCuesOf(withExt(s0, { B: 0 })).loaded).toBe(true);
  });

  it('N6 : gel de fond dès que π ≤ 0 ou que le crédit s’arrête ; dégel quand les deux repartent', () => {
    const s0 = createGame('japan');
    const thaw = { ...withExt(s0, { credit: 1 }), macro: { ...s0.macro, pi12: 0.01 } };
    expect(sceneCuesOf(thaw).frostFloor).toBe(0);
    const deflation = { ...thaw, macro: { ...thaw.macro, pi12: -0.01 } };
    expect(sceneCuesOf(deflation).frostFloor).toBe(CUE.frostBase);
    const noCredit = withExt(thaw, { credit: 0 });
    expect(sceneCuesOf(noCredit).frostFloor).toBe(CUE.frostBase);
  });

  it('N7 : la logistique ralentit au Covid ; alerte énergie seulement avec un choc d’offre', () => {
    const s0 = createGame('eurozone');
    expect(sceneCuesOf(s0).pace).toBe(1);
    expect(sceneCuesOf(s0).energyShock).toBe(0);
    const covid = sceneCuesOf(withExt(s0, { z: -0.12 }));
    expect(covid.pace).toBeCloseTo(CUE.covidFloor, 5);
    const shock = sceneCuesOf({ ...s0, macro: { ...s0.macro, s: CUE.energyFrom + CUE.energySpan } });
    expect(shock.energyShock).toBe(1);
  });

  it('les autres niveaux n’activent aucun indice d’époque', () => {
    for (const id of ['rome', 'germany', 'us'] as const) {
      const c = sceneCuesOf(createGame(id));
      expect([c.rebuild, c.claims, c.frostFloor, c.energyShock]).toEqual([0, 0, 0, 0]);
      expect(c.pace).toBe(1);
      expect(c.build).toBe(-1);
    }
  });
});

describe('thèmes et ville procédurale', () => {
  it('chaque niveau a son propre thème (8, sans doublon ni provisoire)', () => {
    for (const id of LEVEL_ORDER) expect(themeFor(id)).toBeDefined();
    expect(Object.keys(THEMES).sort()).toEqual([...LEVEL_ORDER].sort());
    expect(new Set(LEVEL_ORDER.map((id) => THEME_OF_LEVEL[id])).size).toBe(LEVEL_ORDER.length);
    for (const id of LEVEL_ORDER) expect(themeFor(id).id).toBe(id);
  });

  it.each(Object.values(THEMES).map((t) => [t.id, t] as const))('%s : ville dense, déterministe, points d’intérêt présents', (_id, theme) => {
    const a = buildCity(theme, emptyOut());
    const b = buildCity(theme, emptyOut());
    const n = a.geometry.attributes['position']?.count ?? 0;
    expect(n).toBeGreaterThan(20000);
    expect(b.geometry.attributes['position']?.count).toBe(n);
    for (const k of ['market', 'bank', 'factory', 'crane']) expect(a.out.anchors[k]).toBeDefined();
    expect(a.out.chimneys.length).toBeGreaterThanOrEqual(2);
    expect(a.out.goods.length).toBe(18);
    expect(a.out.cranes.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(a.out)).toBe(JSON.stringify(b.out));
    const pa = a.geometry.attributes['position']?.array ?? [];
    const pb = b.geometry.attributes['position']?.array ?? [];
    let finite = true;
    let same = pa.length === pb.length;
    for (let i = 0; i < pa.length; i++) {
      if (!Number.isFinite(pa[i] as number)) finite = false;
      if (pa[i] !== pb[i]) same = false;
    }
    expect(finite).toBe(true);
    expect(same).toBe(true);
    a.geometry.dispose();
    b.geometry.dispose();
  });

  const build = (id: LevelId) => {
    const r = buildCity(themeFor(id), emptyOut());
    r.geometry.dispose();
    return r.out;
  };

  it('N2 France 1945 : ruines à reconstruire, grues supplémentaires, camions de ravitaillement', () => {
    const t = themeFor('france1945');
    const out = build('france1945');
    expect(out.rebuild.length).toBeGreaterThan(8);
    expect(out.rebuild.every((r) => r.at >= 0 && r.at <= 1)).toBe(true);
    expect(out.cranes.length).toBeGreaterThanOrEqual(4);
    expect(t.fleets?.some((f) => f.kind === 'truck' && f.driver === 'rebuild')).toBe(true);
    expect(t.extras).toContain('rebuild');
    expect(t.traffic).toBeLessThan(0.75);
  });

  it('N3 Royaume-Uni : bus à impériale, foule pilotée par les revendications, chantier à grue jaune', () => {
    const t = themeFor('uk');
    expect(t.fleets?.some((f) => f.kind === 'bus')).toBe(true);
    expect(t.protestBy).toBe('claims');
    expect(build('uk').cranes.length).toBeGreaterThanOrEqual(1);
    expect(build('uk').anchors['bank']).toBeDefined();
  });

  it('N5 France 1983 : port à portiques, cargos et conteneurs, quai en bordure de carte', () => {
    const t = themeFor('france1983');
    const out = build('france1983');
    expect(out.gantries.length).toBe(3);
    expect(out.ships).not.toBeNull();
    expect(out.ships?.berths.length).toBeGreaterThanOrEqual(1);
    expect(t.extras).toEqual(expect.arrayContaining(['ships', 'gantries']));
    expect(t.bounds).toBeDefined();
    expect(t.fleets?.some((f) => f.kind === 'container')).toBe(true);
  });

  it('N6 Japon : teinte hivernale, parc de cerisiers, siège de la Banque du Japon', () => {
    const t = themeFor('japan');
    expect(t.light.cold).toBeDefined();
    expect(t.park).toBeTypeOf('function');
  });

  it('N7 Zone euro : 8 éoliennes, centrale à cheminées, terminal logistique, alertes', () => {
    const t = themeFor('eurozone');
    const out = build('eurozone');
    expect(out.turbines.length).toBe(8);
    expect(out.gantries.length).toBe(3);
    expect(out.ships).not.toBeNull();
    expect(out.chimneys.length).toBeGreaterThanOrEqual(2);
    expect(t.extras).toEqual(expect.arrayContaining(['turbines', 'beacons', 'ships', 'gantries']));
  });
});
