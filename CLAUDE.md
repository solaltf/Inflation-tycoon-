# Inflation Tycoon — Règles du projet

## Objectif
Jeu de simulation macroéconomique 3D isométrique pour réviser l'ESH (CPGE ECG) sur l'inflation, la déflation et la courbe de Phillips. Doit être réellement jouable, punissant et fidèle aux mécanismes du cours.

## Stack
- Vite + React + TypeScript + Three.js (caméra orthographique isométrique) + SVG natif pour la courbe de Phillips et les graphiques.
- Zéro backend, compatible GitHub Pages (`base` configurable dans `vite.config.ts` via `VITE_BASE`, défaut `./`).
- Tests : Vitest (environnement Node) pour `src/engine/`.

## Principes non négociables
1. Esthétique lumineuse (#fafafa, pastel, ombres douces type maquette architecturale). Pas de dark mode.
2. Séparation stricte : `src/engine/` contient toute la logique économique pure (fonctions déterministes testables). `src/scene/` ne fait qu'observer l'état pour animer la 3D.
3. Aucun mur de texte en jeu : l'information passe par les visuels 3D, les badges-auteurs (2-3 mots), les tooltips courts, les graphiques et les mini-quiz "Conseil de crise".
4. Bande de dates persistante en haut à gauche avec contrôles `Play/Pause`, `1x`, `2x`, `3x`.
5. Vérifier les sources dans `/docs/` avant de coder un chiffre historique, une date ou un auteur. Ne rien inventer.

## Règles d'architecture
- **`src/engine/`** : aucune dépendance à React, Three.js, DOM, `Date.now()` ou `Math.random()`. Entrées/sorties = objets sérialisables. Aléa = générateur à graine fixe. Un pas = 1 mois. Tout chiffre ⚙️ vit dans un fichier de paramètres, jamais en dur dans une formule.
- **`src/data/`** : `scenarios.json`, `quiz.json`, `cards.json`, `historical/*.json`. Chaque entrée porte un champ `source` (`"cours"`, `"graphique"` ou `"calibrage"`) et, si `cours`, une référence de section (`"D §3.1.3.3"`).
- **`src/scene/`** : lit l'état du moteur (lecture seule) ; une fonction `update(state, dt)` ; géométries et matériaux **partagés** et 100 % procéduraux ; `devicePixelRatio` plafonné à 2. Aucun calcul économique ici.
- **`src/components/`** : HUD, Phillips SVG, leviers, quiz, cartes, rebirth, tiroirs mobiles. Cibles tactiles ≥ 44 px.
- Une modification de `src/engine/` doit s'accompagner d'un test ; `npm run test:balance` doit rester vert avant tout commit.

## Règles de données (anti-invention)
- **Sources autorisées** : uniquement `docs/cours-inflation.md` et `docs/cours-phillips.md` (synthèses des PDFs du prof). Rien d'autre, pas même « de mémoire ».
- Trois étiquettes obligatoires dans `docs/scenarios-specs.md` : ✅ cours, 📈 lecture graphique, ⚙️ calibrage de jeu.
- Un chiffre ⚙️ **ne doit jamais apparaître** dans un tooltip, un badge, un quiz ou un écran de rebirth comme s'il venait du cours.
- Doute sur un chiffre ⇒ le noter dans « Points à vérifier » de la doc concernée, ne pas trancher en silence.
- Les **errata** du support de cours (`cours-inflation.md` §7) font foi : ex. Piketty `(1+0,08)^100`, Abenomics 2012.
- **Les PDFs du prof ne sont jamais commités** (`.gitignore` : `*.pdf`, `docs/sources/`). Seules nos synthèses vont dans `docs/`.

## Conventions
- Langue de l'interface et des docs : **français**. Code et identifiants : anglais ou français sans accents.
- Convention de signe du change : `q = e × P*/P` (↓ `q` = appréciation réelle = perte de compétitivité-prix).
- Distinguer `rᵉ` (ex ante, demande) et `r` (ex post, dette) ; `r ≈ i − π` ne sert qu'à l'affichage.
- Badge-auteur : `Auteur · mot-clé`, 2-3 mots max, date seulement si elle figure dans le cours.

## Commandes
- `npm run dev` — serveur de développement
- `npm run test` / `npm run test:balance` — tests (moteur, anti-exploit)
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — build de production (dossier `dist/`)

## Skills (`.claude/skills/`)
`econ-engine` · `threejs-iso-diorama` · `course-content-esh` · `ux-game-loop` · `qa-econ-balance` — à invoquer selon la tâche.

## Workflow
Étapes : (0) cadrage ✔ → (1) docs + config ✔ → (2) `src/engine/` + tests anti-exploit → (3) UI React/SVG responsive → (4) scène 3D (Tuto Rome + N1, puis N2-N7) → (5) banque de 60-80 quiz + cartes + comparaison historique + QA. Ne pas anticiper l'étape suivante sans validation.
