// Équations partagées E1-E17 (docs/scenarios-specs.md §2). Fonctions pures, sans état caché.
// Les coefficients ⚙️ sont toujours passés en argument (ils vivent dans params/*.ts).

import { clamp, clamp01, toMonthly } from './math';

// ── E1 — Anticipations adaptatives (Phelps 1967, Friedman 1968) ─────────────────────────────
/** πᵉ_t = πᵉ_{t−1} + λ·(π_{t−1} − πᵉ_{t−1}). */
export const adaptiveExpectation = (prevPiE: number, prevPi: number, lambda: number): number =>
  prevPiE + lambda * (prevPi - prevPiE);

/** Ancrage par la crédibilité (idée Kydland & Prescott 1977), appliqué comme rappel mensuel vers la cible. */
export const anchorExpectation = (piE: number, target: number, C: number, pull: number): number =>
  piE + clamp01(pull * C) * (target - piE);

// ── E2 — Phillips augmentée / E7 — chômage ──────────────────────────────────────────────────
/** π = πᵉ − α·(u − u*) + s. */
export const phillips = (piE: number, alpha: number, u: number, uStar: number, s: number): number =>
  piE - alpha * (u - uStar) + s;

/** u = u* − κ·gap (relation de type Okun, jamais nommée dans le jeu). */
export const okun = (uStar: number, kappa: number, gap: number): number => uStar - kappa * gap;

// ── E3 — Phillips originale (salaires) ──────────────────────────────────────────────────────
/** ẇ = a·u^(−b) − c. */
export const wagePhillips = (u: number, a: number, b: number, c: number): number =>
  a * Math.pow(Math.max(u, 0.005), -b) - c;

// ── E5 — Taux réels exacts (Fisher) ─────────────────────────────────────────────────────────
/** 1 + r = (1 + i)/(1 + π). */
export const realRate = (i: number, pi: number): number => (1 + i) / (1 + Math.max(pi, -0.99)) - 1;
/** rᵉ = (1 + i)/(1 + πᵉ) − 1 → demande / investissement. */
export const realRateExAnte = (i: number, piE: number): number => realRate(i, piE);
/** r = (1 + i^d)/(1 + π) − 1 → dette. */
export const realRateExPost = (iD: number, pi: number): number => realRate(iD, pi);

// ── E6 — Demande : ajustement partiel ───────────────────────────────────────────────────────
export const demandPressure = (prev: number, gapStar: number, theta: number): number =>
  prev + theta * (gapStar - prev);

// ── E8 — Trappe à liquidité (Keynes 1936) ───────────────────────────────────────────────────
export const liquidityPass = (i: number, iFloor: number, iTrap: number): number =>
  clamp((i - iFloor) / (iTrap - iFloor), 0, 1);

/**
 * Canal du taux réel dans la demande : −b·(rᵉ − r*) ; la trappe (pass) bloque la RELANCE monétaire
 * (rᵉ < r*), mais un taux réel ex ante trop haut pèse toujours, y compris en déflation anticipée à i = 0
 * (E8 ✅ : « le taux réel monte malgré i = 0 »).
 */
export const rateChannel = (rE: number, rStar: number, pass: number, b: number): number =>
  rE > rStar ? -b * (rE - rStar) : -b * pass * (rE - rStar);

// ── E9 — Théorie quantitative (Fisher 1911), en log ─────────────────────────────────────────
/** ΔlnP = ΔlnM + ΔlnV − ΔlnT. */
export const quantityTheory = (dlnM: number, dlnV: number, dlnT: number): number => dlnM + dlnV - dlnT;

// ── E10 — Écart inflationniste (Keynes 1936) ────────────────────────────────────────────────
/** Δp = (D − O)/O. */
export const inflationaryGap = (D: number, O: number): number => (D - O) / O;

// ── E12 — Dette publique complète (version mensuelle) ───────────────────────────────────────
/** d_t = d_{t−1}·(1 + i^d)/[(1 + π)(1 + g)] + def, taux annuels convertis au mois, def_m = def/12. */
export function debtStep(d: number, iD: number, pi: number, g: number, def: number): number {
  const next = (d * (1 + toMonthly(iD))) / ((1 + toMonthly(pi)) * (1 + toMonthly(g))) + def / 12;
  return Math.max(0, next);
}

/** Dette privée réelle (Fisher 1933) : D_priv·(1 + i)/(1 + π) − profits (mensuel). */
export const privateDebtStep = (D: number, i: number, pi: number, profitsM: number): number =>
  Math.max(0, (D * (1 + toMonthly(i))) / (1 + toMonthly(pi)) - profitsM);

// ── E14 — Change réel (convention Geerolf : q = e·P*/P) ─────────────────────────────────────
/** Variation annuelle du change nominal : 0 en fixe, φ·(π − π*) en flexible. */
export const nominalDepreciation = (regime: 'fixe' | 'flexible', phi: number, pi: number, piStar: number): number =>
  regime === 'fixe' ? 0 : phi * (pi - piStar);

/** q_t = q_{t−1}·(1 + Δe_m)(1 + π*_m)/(1 + π_m) — forme exacte de Δ%q ≈ Δ%e + π* − π. */
export const realExchangeStep = (q: number, de: number, piStar: number, pi: number): number =>
  (q * (1 + toMonthly(de)) * (1 + toMonthly(piStar))) / (1 + toMonthly(pi));

/** π_T = (1 − κ_T)·π_dom + κ_T·(π* + Δe). */
export const tradablesInflation = (piDom: number, kappaT: number, piStar: number, de: number): number =>
  (1 - kappaT) * piDom + kappaT * (piStar + de);

/** π = ω_N·π_N + ω_T·π_T. */
export const aggregateInflation = (piN: number, piT: number, omegaT: number): number =>
  (1 - omegaT) * piN + omegaT * piT;

/** Pente agrégée α·(ω_N + ω_T·(1 − κ_T)). */
export const aggregateSlope = (alpha: number, omegaT: number, kappaT: number): number =>
  alpha * (1 - omegaT + omegaT * (1 - kappaT));

// ── E16 — Inflation mesurée / perçue ────────────────────────────────────────────────────────
export const measuredInflation = (pi: number, betaSub: number, betaQual: number): number => pi + betaSub + betaQual;

export function perceivedInflation(
  piMes: number,
  piFrequent: number,
  gamma: number,
  betaPer: number,
): number {
  return piMes + gamma * (piFrequent - piMes) + betaPer;
}

// ── E17 — Ratio de sacrifice (d'Arvisenet 2014) ─────────────────────────────────────────────
export function sacrificeRatio(sumGap: number, disinflationPts: number): number | null {
  if (disinflationPts <= 0.5) return null; // recul trop faible pour un ratio interprétable
  return sumGap / disinflationPts;
}

// ── Crédibilité (⚙️, idée ✅ Kydland & Prescott 1977) ──────────────────────────────────────
/** lean ∈ [−1 ; 1] : +1 = la politique va dans le sens de la cible. Rendement décroissant près de 0 et 1. */
export function updateCredibility(C: number, lean: number, speed: number, boost: number): number {
  const delta = lean >= 0 ? speed * lean * (1 - C) * (1 + boost) : speed * lean * C;
  return clamp01(C + delta);
}

// ── E2′ — Bloc Phillips standard (Friedman / Lucas) ─────────────────────────────────────────
export interface PhillipsBlockInput {
  lucas: boolean;
  pressure: number;
  /** Pression de demande qu'auraient produite les leviers et chocs du mois précédent (politique anticipée). */
  pressureAnticipated: number;
  prevSurprise: number;
  surprisePersistence: number;
  uStar: number;
  kappa: number;
  alpha: number;
  /** πᵉ déjà mis à jour (adaptatif + ancrage). */
  piE: number;
  s: number;
  /** Termes additionnels propres au niveau (coûts salariaux, concurrence…). */
  extraPi: number;
}

export interface PhillipsBlockOutput {
  gap: number;
  u: number;
  pi: number;
  piE: number;
  surprise: number;
}

/**
 * Mode normal : gap = pression ; u = u* − κ·gap ; π = πᵉ − α(u − u*) + s.
 * Mode Lucas (E2′) : seule la surprise (pression − pression anticipée) déplace u ;
 * la pression anticipée passe dans πᵉ (λ = 1 sur l'information disponible) ⇒ verticale même à court terme.
 */
export function phillipsBlock(x: PhillipsBlockInput): PhillipsBlockOutput {
  if (!x.lucas) {
    const u = okun(x.uStar, x.kappa, x.pressure);
    return { gap: x.pressure, u, pi: phillips(x.piE, x.alpha, u, x.uStar, x.s) + x.extraPi, piE: x.piE, surprise: 0 };
  }
  const surprise = x.surprisePersistence * x.prevSurprise + (x.pressure - x.pressureAnticipated);
  const u = okun(x.uStar, x.kappa, surprise);
  const piE = x.piE + (x.alpha * x.kappa * x.pressureAnticipated) / 12;
  return { gap: surprise, u, pi: phillips(piE, x.alpha, u, x.uStar, x.s) + x.extraPi, piE, surprise };
}
