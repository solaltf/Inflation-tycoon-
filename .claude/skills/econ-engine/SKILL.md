---
name: econ-engine
description: Écrire ou modifier le moteur macroéconomique pur de Inflation Tycoon (src/engine/) — équations, leviers, scénarios, déterminisme. À utiliser dès qu'on touche à une équation, un paramètre, un levier, un niveau ou l'état de simulation.
---

# econ-engine — Moteur macroéconomique pur

**Source de vérité** : `docs/scenarios-specs.md` (équations E1-E18, niveaux, paramètres) + `docs/cours-inflation.md` / `docs/cours-phillips.md`. Lire la section concernée **avant** d'écrire du code.

## Contraintes de forme
- `src/engine/` = fonctions pures, sans React/Three/DOM, sans `Date.now()`/`Math.random()`. Signature type : `step(state, action, params, rng) => state'`. L'état est sérialisable (JSON) et **immuable** (on retourne un nouvel objet).
- Pas de temps = 1 mois ; taux annualisés en entrée/sortie, conversion `(1+x)^(1/12)−1` en interne. Prix stockés en **log** (hyperinflation allemande).
- Aléa : générateur à graine fixe (`mulberry32` ou équivalent) passé en paramètre.
- Aucune valeur numérique ⚙️ dans une formule : elle vit dans `params/*.ts` avec un commentaire `// ⚙️ calibrage` ou `// ✅ cours : <section>`.

## Équations à respecter à la lettre
- Anticipations adaptatives `πᵉ_t = πᵉ_{t−1} + λ(π_{t−1} − πᵉ_{t−1})` ; ancrage par crédibilité `C` ; mode Lucas = `λ = 1`, seule la surprise agit.
- Phillips augmentée `π = πᵉ − α(u − u*) + s` ; pente 0,5 à partir de 1985 (✅), plus forte avant.
- **Taux réel : exact et en deux versions** — `rᵉ = (1+i)/(1+πᵉ) − 1` (demande/investissement) ; `r = (1+i)/(1+π) − 1` (dette). Ne jamais mélanger.
- **Dette complète** : `d_t = d_{t−1}(1+i^d)/((1+π)(1+g)) + def_t` (déficit primaire inclus).
- **Change** : `q = e·P*/P`, `Δ%q ≈ Δ%e + π* − π`. Fixe : `Δ%e = 0` ; flexible : `Δ%e = φ(π − π*)`. Biens échangeables vs non échangeables : `κ_T` (0,2 fixe / 0,7 flexible).
- Trappe à liquidité : `pass(i) = clamp((i − i_plancher)/(i_piege − i_plancher), 0, 1)`.
- Fisher `M·V = P·T` avec `V` endogène (fuite devant la monnaie) pour l'Allemagne.
- Écart de Keynes `Δp = (D − O)/O` pour la France 1945.
- Blocage des prix ⇒ pénurie (E11) ; ne jamais produire d'effet « gratuit ».

## Leviers et anti-spam
- Chaque levier : effet principal, retard éventuel, **rendement décroissant**, **effet secondaire** (popularité, pénurie, dette, spread, crédibilité).
- Les leviers verrouillés d'un niveau (ex. dévaluation externe dans le SME) doivent lever une erreur explicite côté moteur, pas seulement être masqués côté UI.

## Checklist avant de rendre
1. L'équation modifiée figure dans `scenarios-specs.md` avec ✅/⚙️ ; sinon, la documenter **d'abord**.
2. Un test unitaire couvre le changement (cas limite : `π = −1`, `g = −1`, `i = 0`, hyperinflation).
3. Aucun `NaN`/`Infinity` sur 1 000 pas aléatoires bornés.
4. `npm run test:balance` passe (voir skill `qa-econ-balance`).
5. Les noms de variables correspondent à la table §1.1 des specs.
