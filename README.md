# Inflation Tycoon

Jeu de simulation macroéconomique 3D isométrique pour réviser l'ESH (CPGE ECG 2) sur **l'inflation, la déflation et la courbe de Phillips**. Tu diriges la politique économique d'un pays à huit époques (de Rome en 301 à la zone euro en 2023) ; chaque victoire (*rebirth*) change la carte, l'époque et la règle du jeu.

> **État du projet : étape 3 sur 5.** Les synthèses du cours, le moteur économique et l'interface complète (HUD, courbe de Phillips SVG, quiz, rebirth, écrans d'échec, responsive téléphone/tablette) sont prêts : **le jeu est jouable et publiable**. La scène 3D isométrique (Three.js) remplacera la vue SVG provisoire à l'étape 4.

## Jouer sur ton téléphone ou ta tablette — 4 étapes

Tu n'as rien à installer. GitHub fabrique et héberge le jeu pour toi.

1. **Mets le code sur la branche `main`.**
   Sur GitHub, ouvre ton dépôt, clique sur **Pull requests → New pull request**, choisis ta branche de travail (celle que Claude a utilisée) vers **`main`**, puis **Merge pull request**. Chaque fois que `main` change, le jeu est reconstruit tout seul.
2. **Active GitHub Pages.**
   Dans le dépôt : **Settings → Pages**. Sous **Build and deployment → Source**, choisis **GitHub Actions** (et pas « Deploy from a branch »). Rien d'autre à régler.
   *Dépôt privé ? GitHub Pages demande alors un compte payant. Le plus simple est de passer le dépôt en **public**, ce qui est sans risque : les PDFs du cours ne sont jamais publiés (ils sont exclus par `.gitignore`).*
3. **Attends la coche verte.**
   Onglet **Actions** : le workflow « Déployer sur GitHub Pages » s'exécute (1 à 3 minutes). Quand il affiche une **coche verte ✅**, le jeu est en ligne. Une croix rouge ❌ ? Clique dessus, copie le message d'erreur et envoie-le à Claude.
4. **Ouvre le jeu.**
   L'adresse est `https://<ton-pseudo-GitHub>.github.io/<nom-du-dépôt>/` (elle est aussi affichée dans **Settings → Pages**). Ouvre-la sur ton PC, ta tablette ou ton téléphone.
   - **iPhone / iPad (Safari)** : bouton Partager → **Sur l'écran d'accueil**.
   - **Android (Chrome)** : menu ⋮ → **Ajouter à l'écran d'accueil**.
   - Tourne la tablette en **paysage** pour voir tout le tableau de bord.

## Sur ton ordinateur (facultatif, pour essayer avant de publier)

Il faut [Node.js](https://nodejs.org) (version 22 ou plus).

```bash
npm install        # une seule fois : télécharge les outils
npm run dev        # lance le jeu sur http://localhost:5173
npm test           # lance les tests du moteur
npm run build      # fabrique le site final dans le dossier dist/
```

## Ce que contient le dépôt

| Dossier / fichier | Rôle |
|---|---|
| `docs/cours-inflation.md`, `docs/cours-phillips.md` | Synthèses fidèles de tes cours (seules sources autorisées pour les chiffres du jeu) + **errata** du support |
| `docs/scenarios-specs.md` | Équations, niveaux, conditions de victoire/défaite, badges et courbes de référence |
| `CLAUDE.md` | Règles du projet (architecture, esthétique, interdiction d'inventer des données) |
| `.claude/skills/` | Cinq guides spécialisés (moteur, 3D, contenu du cours, interface, équilibrage) |
| `src/` *(à venir)* | `engine/` (logique économique pure + tests), `data/`, `scene/` (Three.js), `components/` (interface) |
| `.github/workflows/deploy.yml` | Publication automatique sur GitHub Pages à chaque mise à jour de `main` |

## Les 8 niveaux

Tuto **Rome** (301-307) · 1 **Allemagne** (1922-24) · 2 **France** (1945-48) · 3 **Royaume-Uni** (1958-68) · 4 **États-Unis** (1979-83) · 5 **France** (1983-93) · 6 **Japon** (1991-2016) · 7 **Zone euro** (2015-2023).

## Note sur les sources

Les supports de cours (PDFs) ne sont **pas** dans le dépôt. Les chiffres du jeu viennent exclusivement des synthèses dans `docs/`. Les paramètres purement techniques (« calibrage de jeu ») sont signalés ⚙️ et ne sont jamais présentés comme des faits du cours.
