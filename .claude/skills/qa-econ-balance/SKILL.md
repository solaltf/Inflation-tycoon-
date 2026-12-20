---
name: qa-econ-balance
description: Tester et équilibrer Inflation Tycoon — tests anti-exploit par niveau (ne rien faire perd, un seul levier perd, la stratégie du cours gagne de justesse), déterminisme, invariants, réglage des paramètres ⚙️.
---

# qa-econ-balance — Équilibrage et anti-exploit

Les tests vivent dans `src/engine/__tests__/` et tournent sous Node via `npm run test:balance`. **Aucun niveau n'est livré tant que les 3 familles de tests sont vertes.**

## Les 3 tests obligatoires, pour chacun des 8 niveaux
1. **Ne rien faire ⇒ défaite.** Aucune action, aucune carte, graine du niveau.
2. **Spammer un seul levier ⇒ défaite.** Boucle sur **chaque** levier du niveau : valeur maximale (ou répétée à chaque pas) pendant toute la partie. Cas critiques : taux directeur seul (Allemagne, États-Unis, zone euro), relance seule (France 1945, Japon), Édit du maximum seul (Rome, tous niveaux), désindexation seule (France 1983), QE seul (Japon).
3. **Stratégie « cours » ⇒ victoire tendue.** Scripts de stratégie dans `src/engine/__tests__/strategies/*.ts`, un par niveau (voir `docs/scenarios-specs.md` §6). La **marge** de victoire doit être comprise entre ⚙️ 3 % et 15 % de l'objectif.
   - Cas particulier **Japon** : « historique pur » = échec de peu ; « historique + ancrage des anticipations + salaires » = victoire tendue.

## Autres tests
- **Déterminisme** : deux runs, même graine ⇒ trajectoires identiques (comparer les états sérialisés).
- **Invariants** (propriété, 1 000 parties aléatoires à graine fixe) : `pop ∈ [0,100]`, `C ∈ [0,1]`, pas de `NaN`/`Infinity`, `d ≥ 0`, `S ∈ [0,100]`.
- **Distinction `rᵉ` / `r`** : modifier `πᵉ` à `π` constant ne change pas `d` ; modifier `π` à `πᵉ` constant ne change pas la demande directe.
- **Geerolf** : changes fixes → `q` baisse à `e` constant quand `π > π*` ; changes flexibles → `q` baisse moins ; la pente agrégée de Phillips baisse quand `κ_T` augmente.
- **Retards** : un choc de taux ne produit rien avant `L` mois.
- **Ratio de sacrifice** : sur la stratégie « cours » des États-Unis, le ratio de production reste dans ±25 % de 1,14 et celui du chômage dans ±25 % de 0,71 (indicatif, ⚙️).
- **Données** : chaque entrée de `src/data/*.json` a un `source` ; un script vérifie qu'aucune valeur ⚙️ n'est exposée dans `quiz.json`/`cards.json`.

## Procédure d'équilibrage
1. Mesurer avant de toucher : lancer `npm run test:balance -- --reporter=verbose` et noter la marge de victoire.
2. Ne modifier que des **paramètres ⚙️** (`params/*.ts`) ; une valeur ✅ ne se règle jamais pour « faire passer » un test.
3. Si une stratégie triviale gagne : ajouter rendement décroissant ou effet secondaire plutôt que durcir un seuil au hasard.
4. Si la stratégie du cours perd : vérifier d'abord un **bug** (signe, unité mensuelle/annuelle), puis le réglage.
5. Consigner chaque changement de paramètre ⚙️ dans `docs/scenarios-specs.md` §7 (valeur initiale mise à jour) et dans le message de commit.

## Rapport attendu à chaque exécution
Tableau : niveau | inaction | meilleur levier unique (nom, résultat) | stratégie cours (marge) | déterminisme | invariants. Toute ligne rouge bloque la livraison du niveau.
