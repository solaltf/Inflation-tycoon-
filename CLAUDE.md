# Inflation Tycoon — Règles du projet

## Objectif
Jeu de simulation macroéconomique 3D isométrique pour réviser l'ESH (CPGE ECG) sur l'inflation, la déflation et la courbe de Phillips. Doit être réellement jouable, punissant et fidèle aux mécanismes du cours.

## Stack
- Vite + React + TypeScript + Three.js (caméra orthographique isométrique) + SVG natif pour la courbe de Phillips.
- Zéro backend, compatible GitHub Pages (`base` configurable dans `vite.config.ts`).

## Principes non négociables
1. Esthétique lumineuse (#fafafa, pastel, ombres douces type maquette architecturale). Pas de dark mode.
2. Séparation stricte : `src/engine/` contient toute la logique économique pure (fonctions déterministes testables). `src/scene/` ne fait qu'observer l'état pour animer la 3D.
3. Aucun mur de texte en jeu : l'information passe par les visuels 3D, les badges-auteurs (2-3 mots), les tooltips courts, les graphiques et les mini-quiz "Conseil de crise".
4. Bande de dates persistante en haut à gauche avec contrôles `Play/Pause`, `1x`, `2x`, `3x`.
5. Vérifier les sources dans `/docs/` avant de coder un chiffre historique, une date ou un auteur. Ne rien inventer.
