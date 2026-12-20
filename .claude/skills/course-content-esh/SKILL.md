---
name: course-content-esh
description: Produire ou vérifier tout contenu pédagogique de Inflation Tycoon (quiz, cartes, badges, tooltips, écran de rebirth, mémo de copie) en restant strictement fidèle aux synthèses du cours ESH dans docs/.
---

# course-content-esh — Fidélité au cours

## Règle d'or
Chaque chiffre, date, auteur, formule ou citation vient de `docs/cours-inflation.md` ou `docs/cours-phillips.md`. **Aucune invention, aucune donnée « de mémoire »**, même si elle est exacte dans la réalité. Si une information manque, on le signale dans « Points à vérifier », on ne l'ajoute pas.

## Avant d'écrire un contenu
1. Retrouver la ligne source (section `D §…`, `P §…`) et la copier dans le champ `source` de l'entrée de données.
2. Vérifier les **errata** (`cours-inflation.md` §7) : Piketty `(1+0,08)^100`, Abenomics 2012, Volcker chômage « 10,7 % fin 1983 », 0,0→2,1 % = France / 3 % août 2021 = zone euro, ~3 %/an Trente Glorieuses, Reichsmark 1922 (à ne pas utiliser), presse « Le Monde » = sept. 2023.
3. Ne jamais afficher un paramètre ⚙️ comme un fait.

## Format des contenus
- **Quiz « Conseil de crise »** (`src/data/quiz.json`) : `{ id, theme, niveau?, question (≤ 140 car.), choix[3], bonne, feedback (1 ligne, auteur + date), source, difficulté }`. Mauvaises réponses plausibles mais **fausses d'après le cours** ; une seule bonne réponse ; pas de piège de formulation.
- **Banque cible : 60 à 80 questions**, couvrant au minimum : IPC / Laspeyres (161 groupes, ≈ 90 % des b&s, ≈ 200 000 produits, biais de substitution et de qualité, mesurée vs perçue) ; déflation vs désinflation (Bezbakh 2019) ; circuit de Marczewski (1977) ; maladie des coûts (Baumol 1967) ; effet d'encaisses réelles (Pigou 1941 / Patinkin 1948) ; théorie quantitative (Bodin 1568, Hume, Say 1803, Fisher 1911 `M·V = P·T`, Marshall) ; équation de Fisher du taux réel (`r ≈ i − π`, forme exacte) ; euthanasie des rentiers (Keynes) ; plans Barre (1976-78) ; IRA (430 Mds$) ; Zimbabwe (231 millions %) ; cycles Kondratiev / Schumpeter ; régulation concurrentielle vs monopoliste (Boyer & Mistral 1978) ; Phillips, NAWRU/NAIRU, Phelps/Friedman, Lucas, Geerolf, Ilzetzki-Reinhart-Rogoff ; ratio de sacrifice (1,14 / 0,71) ; Bordo & Filardo ; trappe à liquidité.
- **Cartes** (`src/data/cards.json`) : voir le catalogue C1-C12 de `scenarios-specs.md` §3. Nom, source (auteur + date du cours), effet en une ligne, durée.
- **Badges-auteurs** : 2-3 mots (`Auteur · mot-clé`) ; tooltip : formule + une ligne.
- **Rebirth** : 3 puces factuelles max (auteur + date) + graphique joueur vs référence. **Pas de paragraphe.**
- **Mémo de copie** (après chaque rebirth) : 3 puces « à retenir pour la dissertation » ajoutées au carnet.

## Ton et langue
Français clair, phrases courtes, pas de jargon superflu, pas de mur de texte (ligne de feedback ≤ 140 caractères). Les termes du cours restent tels quels (NAIRU, trappe à liquidité, etc.).

## Checklist
- [ ] Chaque entrée a un `source` valide.
- [ ] Aucune date ajoutée de l'extérieur.
- [ ] Au plus une bonne réponse ; 3 choix ; feedback ≤ 140 caractères.
- [ ] Les erreurs du support de cours ne sont **pas** reproduites.
- [ ] Les formulations ont un équivalent exact dans la synthèse (grep du chiffre dans `docs/`).
