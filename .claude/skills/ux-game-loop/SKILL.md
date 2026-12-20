---
name: ux-game-loop
description: Concevoir l'interface et la boucle de jeu de Inflation Tycoon (HUD, bande de dates, KPI, panneau Phillips SVG, leviers, quiz, cartes, rebirth, tiroirs mobiles, tactile). À utiliser pour tout composant React ou toute règle de boucle (pause, vitesse, alertes, quiz).
---

# ux-game-loop — HUD, boucle de jeu, tactile

## Disposition du HUD (fidèle à `IMG_0537.png`)
- **Haut gauche, persistant dans tous les niveaux** : bandeau `Mois Année` + `Play/Pause`, `1x`, `2x`, `3x`.
- **Haut** : barre KPI compacte — inflation globale / sous-jacente, chômage, taux nominal et réel, croissance, popularité, **objectif de rebirth propre au pays** (jauge).
- **Droite** : panneau **Courbe de Phillips SVG** (point joueur temps réel, NAIRU/NAWRU, courbe de court terme qui se déplace quand `πᵉ` bouge ; courbe verticale en mode Friedman/Lucas ; bascule changes fixes/flexibles au niveau France 1983). **Pas de paragraphe sous la courbe** : un badge court.
- **Gauche** : 2 alertes visibles max (courtes), pouvant déclencher un événement ou un quiz.
- **Bas** : 4 groupes de leviers compacts — *Monétaire*, *Budgétaire*, *Travail/Salaires*, *Structurel* — chacun avec badge-auteur (2-3 mots), tooltip court avec formule, et **1 à 3 emplacements de cartes « sorts »**.
- Les chiffres de la maquette (8,4 %, NAIRU 5 %…) sont **décoratifs** : ne pas les coder.

## Boucle de jeu
1. `tick` = 1 mois, vitesse 1x/2x/3x = 1/2/4 pas/s ; `Pause` fige aussi les animations de scène.
2. **Quiz « Conseil de crise »** : pause automatique à toute alerte critique et tous les 6 mois ; carte flottante : 1 question, 3 choix, feedback 1 ligne (auteur + date) ; bonne réponse ⇒ carte tirée du pool du niveau.
3. **Cartes** : 1 à 3 emplacements ; clic = activation ; recharge/durée visibles par un anneau (pas de texte).
4. **Fin de niveau** : rebirth (victoire) ou **replay d'échec** avec la cause en une image.
5. Sauvegarde locale (`localStorage`) : niveau atteint, scores, carnet des notions, difficulté. Rien envoyé au réseau.

## Responsive et tactile (obligatoire)
- Cibles tactiles **≥ 44 × 44 px** ; pas de survol obligatoire (tooltip aussi à l'**appui long**).
- **Tablette paysage** : HUD complet. **Téléphone** : KPI réduits à 3 + icône ; Phillips et leviers en **tiroirs repliables** (bords droit/bas) ; la scène 3D reste visible quand les tiroirs sont fermés.
- Gestes : pinch-zoom + pan à un doigt (`OrbitControls`), pas de scroll de page (`touch-action: none` sur le canvas).
- Unités fluides (`clamp`, `vh/vw`), `env(safe-area-inset-*)`, pas de dépendance au `:hover`.

## Style
- Fond `#fafafa`, cartes blanches semi-transparentes, ombres douces, coins arrondis ; couleurs pastel ; pas de dark mode ; police système.
- **Aucun mur de texte** : titres ≤ 4 mots, tooltips ≤ 2 lignes, feedback ≤ 140 caractères.
- Accessibilité : contraste ≥ 4,5:1 sur texte, états non codés par la couleur seule, `aria-label` sur les boutons-icônes, `prefers-reduced-motion` respecté.

## Checklist
- [ ] Capture à 390×844 et 1180×820 (Playwright).
- [ ] Bande de dates visible dans tous les niveaux, même quiz ouvert.
- [ ] Aucun contrôle < 44 px ; pas de scroll horizontal.
- [ ] Le composant lit l'état du moteur, ne le calcule jamais.
