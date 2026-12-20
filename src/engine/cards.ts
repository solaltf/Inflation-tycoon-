// Catalogue des 12 cartes « sorts » (specs §3) : durée, recharge, effets lus par les niveaux.

import type { CardId, CardsState, GameState } from './types';
import { GLOBAL } from './params/global';

export interface CardDef {
  id: CardId;
  name: string;
  badge: string;
  /** Mois d'effet ; 0 = instantané ; −1 = permanent. */
  duration: number;
  source: 'cours' | 'calibrage';
  /** Référence de la synthèse du cours pour le nom / l'auteur / la date. */
  ref: string;
  /** Origine de la durée : ✅ cours ou ⚙️ calibrage. */
  durationSource: 'cours' | 'calibrage';
}

export const CARDS: Record<CardId, CardDef> = {
  C1: { id: 'C1', name: 'Règle crédible', badge: 'Kydland · règle', duration: 6, source: 'cours', ref: 'cours-inflation §3.2 (Kydland & Prescott 1977)', durationSource: 'cours' },
  C2: { id: 'C2', name: 'Édit du maximum', badge: 'Dioclétien · 301', duration: 3, source: 'cours', ref: 'cours-inflation §2.1 [D §1.1.1.1]', durationSource: 'cours' },
  C3: { id: 'C3', name: 'Plan Dawes', badge: 'Dawes · 1924', duration: 12, source: 'cours', ref: 'cours-inflation §2.1 [D §1.1.3]', durationSource: 'calibrage' },
  C4: { id: 'C4', name: 'Choc de productivité', badge: 'Bordo · Good', duration: 6, source: 'cours', ref: 'cours-inflation §4.4 (Bordo & Filardo 2005)', durationSource: 'calibrage' },
  C5: { id: 'C5', name: 'PEPP / LTRO', badge: 'LTRO · 3 ans', duration: 9, source: 'cours', ref: 'cours-inflation §4.4-4.5', durationSource: 'calibrage' },
  C6: { id: 'C6', name: 'Panier Laspeyres', badge: 'INSEE · Laspeyres', duration: 3, source: 'cours', ref: 'cours-inflation §1', durationSource: 'calibrage' },
  C7: { id: 'C7', name: 'Rentenmark', badge: 'Rentenmark · gage', duration: 0, source: 'cours', ref: 'cours-inflation §2.1 [D §1.1.3]', durationSource: 'calibrage' },
  C8: { id: 'C8', name: 'Désindexation', badge: 'Mauroy · désindex.', duration: -1, source: 'cours', ref: 'cours-inflation §4.3', durationSource: 'calibrage' },
  C9: { id: 'C9', name: 'Forward guidance', badge: 'Forward · guidance', duration: 12, source: 'cours', ref: 'cours-inflation §4.4', durationSource: 'calibrage' },
  C10: { id: 'C10', name: 'Chèque énergie 100 €', badge: 'Chèque · énergie', duration: 6, source: 'cours', ref: 'cours-inflation §2.3', durationSource: 'calibrage' },
  C11: { id: 'C11', name: 'Plan Barre', badge: 'Barre · 1976', duration: 6, source: 'cours', ref: 'cours-inflation §2.3 [D §1.3]', durationSource: 'calibrage' },
  C12: { id: 'C12', name: 'Lois Hartz', badge: 'Hartz · 2003', duration: 12, source: 'cours', ref: 'cours-inflation §3.3', durationSource: 'calibrage' },
};

/** Effets actifs ce mois-ci, lus par le moteur générique et par les niveaux. */
export interface CardMods {
  freeze: boolean; // C2, C11
  credibleRule: boolean; // C1
  dawes: boolean; // C3
  productivity: boolean; // C4
  liquidity: boolean; // C5
  laspeyres: boolean; // C6
  deindex: boolean; // C8
  forwardGuidance: boolean; // C9
  energyCheque: boolean; // C10
  barre: boolean; // C11
  hartz: boolean; // C12
}

export function cardMods(cards: CardsState): CardMods {
  const on = (id: CardId): boolean => cards.active.some((c) => c.id === id);
  return {
    freeze: on('C2') || on('C11'),
    credibleRule: on('C1'),
    dawes: on('C3'),
    productivity: on('C4'),
    liquidity: on('C5'),
    laspeyres: on('C6'),
    deindex: on('C8'),
    forwardGuidance: on('C9'),
    energyCheque: on('C10'),
    barre: on('C11'),
    hartz: on('C12'),
  };
}

/** Décompte mensuel : durée, expiration, recharge. Mute l'objet passé (copie de travail). */
export function tickCards(cards: CardsState, onExpire: (id: CardId) => void): void {
  for (const id of Object.keys(cards.cooldown) as CardId[]) {
    const left = (cards.cooldown[id] ?? 0) - 1;
    if (left <= 0) delete cards.cooldown[id];
    else cards.cooldown[id] = left;
  }
  const still = [];
  for (const c of cards.active) {
    if (c.remaining < 0) {
      still.push(c);
      continue;
    }
    const remaining = c.remaining - 1;
    if (remaining <= 0) {
      cards.cooldown[c.id] = GLOBAL.cardCooldown;
      onExpire(c.id);
    } else still.push({ id: c.id, remaining });
  }
  cards.active = still;
}

export const isCardActive = (s: GameState, id: CardId): boolean => s.cards.active.some((c) => c.id === id);
