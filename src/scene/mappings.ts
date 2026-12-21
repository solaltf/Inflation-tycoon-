// Mapping déclaratif « indicateur → effet visuel » (lecture seule de l'état du moteur, aucune formule économique).
// Les seuils ci-dessous sont des seuils d'AFFICHAGE ⚙️ : ils ne sont jamais montrés comme des chiffres du cours.

import type { AlertSeverity, GameState, LevelId, VisualSignals } from '../engine';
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
};
