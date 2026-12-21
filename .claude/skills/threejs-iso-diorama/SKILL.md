---
name: threejs-iso-diorama
description: Construire ou modifier la scène 3D isométrique de Inflation Tycoon (src/scene/) — caméra orthographique, diorama pastel, thèmes d'époque, effets visuels pilotés par l'état du moteur, performance mobile.
---

# threejs-iso-diorama — Scène 3D isométrique

La scène **observe** l'état du moteur (lecture seule) et **montre** l'économie. Aucun calcul économique ici.

## Direction artistique (non négociable)
- Fond `#fafafa`, **pas de dark mode**. Couleurs pastel mates : `MeshStandardMaterial`, `roughness` 0,75-0,9, `metalness` 0.
- Ombres douces : `renderer.shadowMap.type = THREE.PCFSoftShadowMap`, une `DirectionalLight` principale + `HemisphereLight` douce ; `shadow.mapSize` 1024-2048, frustum resserré sur le diorama.
- Style **maquette architecturale** : socle plat (tuile carrée avec bord arrondi), bâtiments en volumes simples, bords légèrement biseautés, petits arbres/voitures en primitives.
- Caméra : `OrthographicCamera`, angle isométrique (≈ 35,26° d'élévation, 45° d'azimut), `OrbitControls` **limités** (pas de rotation verticale libre ; zoom pincé + pan à un doigt ; `enableRotate` restreint à l'azimut).

## Performance mobile / tablette (60 FPS)
- `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
- **Zéro texture externe** : tout est procédural (géométries primitives, couleurs unies, `CanvasTexture` minuscule seulement si indispensable pour du texte flottant).
- **Géométries et matériaux partagés** (un cache global par type) ; `InstancedMesh` pour la foule, les voitures, les arbres, les flocons.
- Pas d'allocations dans la boucle `update` ; nombre de lumières projetant des ombres = 1 ; `renderer.shadowMap.autoUpdate = false` sauf si les ombres bougent.
- Réduire automatiquement la qualité (ombres, instances) si le FPS moyen passe sous 45.
- `dispose()` propre au changement de niveau.

## Contrat avec le moteur
- API unique : `scene.update(state: GameState, dt: number)`. Mapping visuel déclaratif (fichier `src/scene/mappings.ts`) du type « indicateur → effet ».
- Exemples de mapping (voir `docs/scenarios-specs.md`) :
  - `π ↑` : étiquettes flottantes `+%` sur les marchés ; couleurs chaudes légères.
  - `u ↑` : foule devant les bureaux ; chantiers/grues **à l'arrêt** (rotation stoppée).
  - `pop ↓` : manifestants devant la banque centrale (Eccles Building au N4 : **tracteurs**).
  - `S` (pénurie) : étals vides, files d'attente, pastille rouge ; marché noir = silhouettes dans une ruelle.
  - Déflation : teinte **bleutée/glacée**, flocons, banques « figées » (volets baissés).
  - Allemagne : `V` visible (vitesse des brouettes de billets), prix qui s'allongent sur les étals.
  - `π ≈ cible` : fumées d'usine blanches fines ; surchauffe : fumées sombres épaisses.
- **Interdit** : lire le DOM, faire des appels réseau, modifier l'état du moteur.

## Thèmes d'époque (`src/scene/themes/`)
Un fichier par époque (Rome 301-307, Allemagne 1922-24, France 1945-48, R.-U. 1958-68, É.-U. 1979-83, France 1983-93, Japon 1991-2016, Zone euro 2015-23) exportant : palette, lumière (teinte, angle du soleil), bâtiments-signature, props animés. Les **dates et lieux** affichés doivent venir de `docs/scenarios-specs.md`.

## Checklist avant de rendre
1. Rendu clair, aucune zone noire, texte lisible sur fond `#fafafa`.
2. Test sur viewport 390×844 (téléphone) et 1180×820 (tablette paysage) ; scène visible même avec les tiroirs repliés.
3. Capture d'écran Playwright (Chromium préinstallé) jointe au compte rendu.
4. `dispose()` testé (pas de fuite de géométries après 3 changements de niveau).
