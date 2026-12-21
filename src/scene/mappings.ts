// Mapping déclaratif « indicateur → effet visuel » (lecture seule de l'état du moteur, aucune formule économique).
// Les seuils ci-dessous sont des seuils d'AFFICHAGE ⚙️ : ils ne sont jamais montrés comme des chiffres du cours.

import type { AlertSeverity, GameState, LevelId, VisualSignals } from '../engine';
import { EUROZONE } from '../engine/params/eurozone';
import { FRANCE1945 } from '../engine/params/france1945';
import { US } from '../engine/params/us';
import { big, nf, signedPct } from '../game/format';

/** Seuils d'affichage des bulles et effets (⚙️ calibrage visuel). */
export const CUE = {
  /** Intensité de la boucle de Marczewski au-delà de laquelle « Revendications salariales ! » apparaît. */
  wageClaims: 0.55,
  /** Au-delà : l'arc du circuit salaires → consommation → prix est dessiné (spirale qui s'emballe). */
  spiral: 0.8,
  /** Pénurie : pastille rouge « Étals vides ». */
  shortage: 0.45,
  /** Allemagne : vitesse de circulation à partir de laquelle « la monnaie brûle les doigts » s'affiche. */
  burning: 0.72,
  /** Inflation (glissement annuel) donnant la teinte chaude maximale. */
  heatPi: 0.3,
  /** Mois d'occupation de la rue par les tracteurs après l'événement. */
  tractorStay: 6,
  /** N2 : rapport O / O de départ pour lequel la reconstruction est nulle (rubans de ruines) puis complète. */
  rebuildFrom: 1.0,
  rebuildTo: 1.2,
  /** N3 : écart sous u* (points de chômage) qui donne la foule pleine ; intensité de Marczewski où elle naît, plage jusqu'à la foule pleine. */
  claimsUGap: 0.008,
  claimsFrom: 0.25,
  claimsSpan: 0.5,
  /** N5 : solde commercial (Mds€) des quais à l'arrêt / en pleine activité ; au-dessus de `paceFrom` (part de la plage) les portiques démarrent. */
  tradeLow: -20,
  tradeHigh: 20,
  paceFrom: 0.25,
  paceSpan: 0.5,
  /** N6 : givre de fond (léger) tant que la déflation n'est pas brisée. */
  frostBase: 0.3,
  /** N7 : choc d'offre importé (annualisé) où l'alerte énergie démarre, puis plage jusqu'à l'alerte pleine. */
  energyFrom: 0.015,
  energySpan: 0.04,
  /** N7 : rythme minimal des éoliennes et de la logistique au plus fort du choc Covid. */
  covidFloor: 0.1,
} as const;

/** Tableau des effets (documentation vivante, utilisé aussi par les tests de lecture). */
export const MAPPING: { signal: keyof VisualSignals | string; effect: string }[] = [
  { signal: 'factorySmoke', effect: 'Débit et teinte des fumées (blanches fines → sombres épaisses)' },
  { signal: 'protestLevel', effect: 'Personnages de la place qui se massent devant la banque centrale, pancartes' },
  { signal: 'shortageLevel', effect: 'Étals qui se vident, file d’attente, pastille rouge' },
  { signal: 'frostLevel', effect: 'Givre sur toits et sols, flocons, teinte bleutée' },
  { signal: 'marczewskiLoopIntensity', effect: 'Bulle « Revendications salariales ! », arc du circuit de Marczewski' },
  { signal: 'velocitySpeed', effect: 'Vitesse et nombre des brouettes de billets (Allemagne)' },
  { signal: 'constructionActivity', effect: 'Rotation de la grue (arrêtée si faible), circulation' },
  { signal: 'π (glissement annuel)', effect: 'Badge prix perçu 🥖 sur le marché, teinte chaude légère' },
  { signal: 'alertes moteur', effect: 'Triangles rouge (banque centrale) / jaune (usines)' },
  { signal: 'capacité O (N2)', effect: 'Étages qui repoussent sur les ruines, grues et camions qui s’activent' },
  { signal: 'chômage bas + salaires (N3)', effect: 'Foule revendicative devant le marché' },
  { signal: 'solde commercial B (N5)', effect: 'Portiques et cargos : à l’arrêt si B < 0, chargés et en route si B ≥ 0' },
  { signal: 'gel + crédit (N6)', effect: 'Givre de fond tant que la déflation tient ; grues et trafic figés ; lumière qui se réchauffe au dégel' },
  { signal: 'Covid et choc d’offre (N7)', effect: 'Éoliennes et logistique ralenties ; alertes sur la centrale et le marché' },
  { signal: 'événement tracteurs (N4)', effect: 'Tracteurs qui bloquent la rue devant l’Eccles Building' },
  { signal: 'édit du maximum (Tuto)', effect: 'Panneau « Édit du maximum · 301 » sur le forum' },
];

export interface SceneCues {
  /** 0..1 : teinte chaude (inflation). */
  heat: number;
  /** Texte du badge prix perçu. */
  price: string;
  /** Sens : 1 hausse, −1 baisse, 0 stable. */
  priceDir: -1 | 0 | 1;
  wageClaims: boolean;
  /** 0..1 si la spirale s'emballe, sinon 0. */
  spiral: number;
  shortage: boolean;
  bankAlert: { severity: AlertSeverity; label: string } | null;
  factoryAlert: { severity: AlertSeverity; label: string } | null;
  tractors: boolean;
  edict: boolean;
  burning: boolean;
  /** 0..1 : reconstruction (N2). */
  rebuild: number;
  /** Activité de chantier/circulation effective 0..1, ou −1 pour garder le signal du moteur. */
  build: number;
  /** 0..1 : foule revendicative devant le marché (N3). */
  claims: number;
  /** 0..1 : rythme des infrastructures (portiques, cargos, éoliennes, logistique). */
  pace: number;
  /** Cargos chargés (balance excédentaire / chaînes de valeur actives). */
  loaded: boolean;
  /** Givre de fond (N6), plancher du gel visuel. */
  frostFloor: number;
  /** 0..1 : choc d'offre importé (N7). */
  energyShock: number;
}

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : Number.isFinite(x) ? x : 0);

export function priceBadge(level: LevelId, s: GameState): { text: string; dir: -1 | 0 | 1 } {
  const m = s.macro;
  if (level === 'rome') {
    const idx = Math.exp(m.logP);
    return { text: `Prix ×${nf(idx, idx < 10 ? 2 : 1)}`, dir: idx > 1.005 ? 1 : idx < 0.995 ? -1 : 0 };
  }
  if (level === 'germany') {
    const idx = Math.exp(m.logP);
    return { text: m.piM > 0.5 ? `Pain ×${big(idx)}` : `Pain ${signedPct(m.piM, 0)}/mois`, dir: m.piM > 0.001 ? 1 : m.piM < -0.001 ? -1 : 0 };
  }
  return { text: `Pain ${signedPct(m.pi12, 1)}`, dir: m.pi12 > 0.0005 ? 1 : m.pi12 < -0.0005 ? -1 : 0 };
}

const smooth = (x: number): number => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** Indices propres à chaque époque (lecture seule de l'état ; seuils d'affichage ⚙️ dans CUE). */
function eraCues(s: GameState): Pick<SceneCues, 'rebuild' | 'build' | 'claims' | 'pace' | 'loaded' | 'frostFloor' | 'energyShock'> {
  const v = s.visualSignals;
  const base = { rebuild: 0, build: -1, claims: 0, pace: 1, loaded: true, frostFloor: 0, energyShock: 0 };
  switch (s.level) {
    case 'france1945': {
      const o0 = FRANCE1945.Q0 - FRANCE1945.G0;
      const rebuild = clamp01(((s.ext['O'] ?? o0) / o0 - CUE.rebuildFrom) / (CUE.rebuildTo - CUE.rebuildFrom));
      return { ...base, rebuild, build: Math.max(rebuild, v.constructionActivity) };
    }
    case 'uk': {
      const lowU = clamp01((s.macro.uStar - s.macro.u) / CUE.claimsUGap);
      const wageRun = clamp01((v.marczewskiLoopIntensity - CUE.claimsFrom) / CUE.claimsSpan);
      return { ...base, claims: lowU * wageRun };
    }
    case 'france1983': {
      const b = s.ext['B'] ?? 0;
      const trade = clamp01((b - CUE.tradeLow) / (CUE.tradeHigh - CUE.tradeLow));
      return { ...base, pace: 0.12 + 0.88 * clamp01((trade - CUE.paceFrom) / CUE.paceSpan), loaded: b >= 0 };
    }
    case 'japan': {
      const thaw = s.macro.pi12 > 0 && (s.ext['credit'] ?? 0) > 0;
      return { ...base, frostFloor: thaw ? 0 : CUE.frostBase };
    }
    case 'eurozone': {
      const slow = clamp01(-(s.ext['z'] ?? 0) / Math.abs(EUROZONE.covidZ));
      return { ...base, pace: 1 - (1 - CUE.covidFloor) * smooth(slow), energyShock: clamp01((s.macro.s - CUE.energyFrom) / CUE.energySpan) };
    }
    default:
      return base;
  }
}

export function sceneCuesOf(s: GameState): SceneCues {
  const v = s.visualSignals;
  const crit = s.alerts.find((a) => a.severity === 'critical') ?? null;
  const warn = s.alerts.find((a) => a.severity !== 'critical') ?? null;
  const pb = priceBadge(s.level, s);
  const cd = s.ext['tractorCooldown'] ?? 0;
  return {
    heat: clamp01(Math.max(0, s.macro.pi12) / CUE.heatPi),
    price: pb.text,
    priceDir: pb.dir,
    // Spirale prix-salaires (Marczewski) : sans objet dans la Rome de 301 (pas de salariat indexé dans le cours).
    wageClaims: s.level !== 'rome' && v.marczewskiLoopIntensity >= CUE.wageClaims,
    spiral: s.level !== 'rome' && v.marczewskiLoopIntensity >= CUE.spiral ? v.marczewskiLoopIntensity : 0,
    shortage: v.shortageLevel >= CUE.shortage,
    bankAlert: crit ? { severity: crit.severity, label: crit.label } : null,
    factoryAlert: warn ? { severity: warn.severity, label: warn.label } : null,
    tractors: s.level === 'us' && cd > US.tractorCooldown - CUE.tractorStay,
    edict: s.level === 'rome' && (s.levers['priceFreeze'] ?? 0) >= 0.5,
    burning: s.level === 'germany' && v.velocitySpeed >= CUE.burning,
    ...eraCues(s),
  };
}

export const NO_CUES: SceneCues = {
  heat: 0,
  price: '',
  priceDir: 0,
  wageClaims: false,
  spiral: 0,
  shortage: false,
  bankAlert: null,
  factoryAlert: null,
  tractors: false,
  edict: false,
  burning: false,
  rebuild: 0,
  build: -1,
  claims: 0,
  pace: 1,
  loaded: true,
  frostFloor: 0,
  energyShock: 0,
};
