# Inflation Tycoon — Spécifications des scénarios et du moteur

> **Légende des sources** (obligatoire pour tout chiffre) :
> - ✅ **cours** : chiffre, date, auteur ou formule présent dans `cours-inflation.md` / `cours-phillips.md` (donc dans les PDFs du prof).
> - 📈 **lecture graphique** : valeur lue sur une illustration du cours (±5 % de l'échelle) ; ne jamais l'afficher avec plus de précision que l'original.
> - ⚙️ **calibrage de jeu** : paramètre interne choisi pour la jouabilité. **Jamais affiché comme un fait du cours** (pas de tooltip, pas de quiz, pas de badge). Modifiable librement par `qa-econ-balance`, sans source.
>
> Modifier une valeur ✅ ou 📈 exige de re-vérifier les PDFs. Modifier une valeur ⚙️ exige seulement de relancer `npm run test:balance`.

---

## 1. Conventions du moteur

- **Pas de temps : 1 mois.** Date de départ et de fin propres à chaque niveau. Vitesses 1x/2x/3x = nombre de pas par seconde de jeu (⚙️ 1, 2, 4 pas/s).
- **Déterminisme** : générateur pseudo-aléatoire à graine fixe (`seed` du niveau) ; aucune dépendance à `Date.now()`/`Math.random()` dans `src/engine/`.
- **Taux annualisés** dans l'interface ; conversion interne `x_m = (1 + x)^(1/12) − 1`. L'indice des prix est stocké en **logarithme** (Allemagne 1923 : > ×10¹⁰). L'inflation affichée est le **glissement annuel** `P_t/P_{t−12} − 1` (✅ `π = (I_{t+n} − I_t)/I_t`), sauf Allemagne et Rome (affichage mensuel ou indice).
- **Retards** : `L` mois pour la transmission des taux (⚙️ 6 à 12) ; file d'attente FIFO dans l'état.
- **Unités du niveau « France 1945 »** : « milliards » sans unité monétaire, comme le cours (6 000, 2 750, 1 400, 700).

### 1.1 Variables d'état

| Symbole | Sens | Remarque |
|---|---|---|
| `P` | niveau général des prix (log) | |
| `π` | inflation réalisée (annualisée) | ex post |
| `π_core` | inflation sous-jacente | exclut `s` (énergie/matières), taxes ; ✅ concept |
| `π_mes` / `π_per` | inflation **mesurée** (IPC) / **perçue** | ✅ concepts (§2, E16) |
| `πᵉ` | inflation anticipée | |
| `C` | crédibilité de la banque centrale `[0 ; 1]` | ⚙️ (idée K&P ✅) |
| `u`, `u*` | chômage, chômage naturel / NAIRU | |
| `gap` | écart de production (% du PIB potentiel) | |
| `g`, `g_pot` | croissance annualisée, croissance potentielle | |
| `i`, `rᵉ`, `r` | taux directeur ; taux réel **ex ante** ; taux réel **ex post** | ✅ Fisher |
| `d` | dette publique / PIB | |
| `def` | déficit primaire / PIB | |
| `pop` | popularité `[0 ; 100]` | |
| `S` | pénurie `[0 ; 100]` | |
| `M`, `V`, `T` | masse monétaire, vitesse, transactions | ✅ Fisher 1911 |
| `q`, `e` | taux de change réel, nominal | convention Geerolf, §2 E14 |
| `B` | solde commercial | niveau France 1983 |
| `s` | choc d'offre (énergie, chaînes de valeur) | |

---

## 2. Équations finales (✅ forme du cours / ⚙️ calibrage)

Chaque équation indique ce qui est **✅ dans le cours** (la forme, l'auteur) et ce qui est **⚙️** (les coefficients).

### Anticipations et prix
**E1 — Anticipations adaptatives ✅ (Phelps 1967, Friedman 1968)**
`πᵉ_t = πᵉ_{t−1} + λ·(π_{t−1} − πᵉ_{t−1})`   avec `λ` ⚙️ (≈ 0,25 par trimestre, converti au mois).
*Ancrage ⚙️ (idée ✅ Kydland & Prescott 1977 : règle vs discrétion)* : `πᵉ_t ← (1 − C_t)·πᵉ_t + C_t·π_cible`. La carte *Règle crédible* force `C → 1` pendant 6 mois ✅ (durée donnée par la spécification de la carte).
*Mode « Lucas » ✅ (Lucas 1972)* : `λ = 1` et seule la **surprise** `π − πᵉ` agit sur `u` (voir E2').

**E2 — Courbe de Phillips augmentée ✅ (forme néo-keynésienne + anticipations)**
`π_t = πᵉ_t − α·(u_t − u*) + s_t`
`α` ⚙️ : **1,0** pour les niveaux d'avant 1980 (pente forte) ; **0,5** à partir de 1985 (✅ ordre de grandeur : « pente stable autour de 0,5 en valeur absolue »). Court terme : courbe décroissante ; **long terme** : verticale en `u*` (✅ Friedman) car `πᵉ` rattrape `π` (E1).
**E2′ — Mode Lucas ✅** : `u_t − u* = −β·(π_t − πᵉ_t)` ; avec `λ = 1`, toute politique **annoncée** et crédible laisse `u = u*` ; seule une **surprise** (décision hors règle, choc non annoncé) déplace `u` ⇒ courbe **verticale même à court terme**.

**E3 — Phillips originale, salaires (R.-U.) ✅ (Phillips 1958 ; Samuelson & Solow 1960)**
`ẇ_t = a·u_t^(−b) − c` (hyperbole convexe décroissante ; `a, b, c` ⚙️), calibrée pour que **`ẇ = 2,6 %` quand `u = 3,5 %`** (✅ exemple du cours) et `ẇ = 0` au **NAWRU** `u_n` (✅ chômage tel que les salaires n'augmentent pas).
`π_t = ẇ_t − prod_t + marge_t` (✅ coûts salariaux unitaires ; `prod` = productivité, `marge` ⚙️).
NAIRU ✅ : chômage tel que `ẇ = prod`  (ici 3,5 % car `prod = 2,6 %`, exemple du cours).

**E4 — Spirale salaires-prix ✅ (Marczewski 1977 ; Kaldor, Kalecki)**
`ẇ_t = ι·π_{t−1} + (1 − ι)·πᵉ_t − δ·(u_t − u*) + conflit_t`
`ι ∈ [0 ; 1]` = **degré d'indexation** (⚙️ initial 0,8 en 1958, 0,9 en 1983) ; le levier *désindexation* (Mauroy ✅) fait baisser `ι` ; `conflit` ⚙️ = tension sur le partage de la VA. La spirale est « active » si `ι·(pass-through prix→coûts) ≥ 1`.
**Canal salaire-consommation ✅** : part `κ_w = 0,5` de l'écart de demande (✅ « pratiquement la moitié ») passe par `ẇ ↑ ⇒ consommation ↑ ⇒ prix ↑`.

### Taux d'intérêt et demande
**E5 — Taux réels ✅ (Fisher) — distinction ex ante / ex post**
`rᵉ_t = (1 + i_t)/(1 + πᵉ_t) − 1`  → **utilisé dans la demande / l'investissement** (décisions prospectives).
`r_t  = (1 + i_t)/(1 + π_t) − 1`  → **utilisé dans la dynamique de la dette** (inflation réalisée).
(`r ≈ i − π` n'est qu'une approximation affichée dans l'info-bulle ; le moteur utilise la forme exacte `1 + r = (1 + i)/(1 + π)`.)

**E6 — Demande ⚙️ (canaux ✅ : Fisher, Pigou, Keynes)**
`gap_t = ρ·gap_{t−1} − b·(rᵉ_{t−L} − r*)·pass(i) + c·(def_t − def_neutre) + d_QE·QE_t − f·D_priv_t + h·(q_t/q_0 − 1)·flex − k_P·max(0, π_t − π_cible) + z_t`
- `rᵉ` **retardé de L mois** (6-12 ⚙️) ;
- `pass(i)` : **trappe à liquidité** (E8) ;
- `def` : déficit primaire (budget) ;
- `D_priv` : **désendettement privé** (✅ Fisher 1933 / Minsky 1982 : le service de la dette réelle consomme la demande) = `max(0, dette_privée_réelle − seuil)` ;
- `k_P` : **effet d'encaisses réelles** ✅ (Pigou 1941, Patinkin 1948 : `M^d/P` ↓ avec l'inflation ⇒ épargne ↑ ⇒ demande ↓) ;
- `h·flex` : détournement de demande vers l'étranger en changes flexibles (E14) ;
- `z` : chocs de demande scriptés par niveau (krach, Covid…).
Tous les coefficients (`ρ, b, c, d_QE, f, h, k_P`) sont ⚙️.

**E7 — Chômage ⚙️ (relation de type Okun, jamais nommée dans le jeu)**
`u_t = u*_t − κ·gap_t`, avec `κ` ⚙️ ≈ 0,4.
`u*` : **fixe** en mode Friedman/Lucas (✅ « chômage naturel exogène ») ; en mode néo-keynésien (Royaume-Uni 1958) `u*` ⚙️ bouge lentement avec la durée du chômage (hystérèse simple, ✅ « NAIRU endogène »).

**E8 — Trappe à liquidité ✅ (Keynes 1936)**
`pass(i) = clamp( (i − i_plancher) / (i_piege − i_plancher), 0, 1 )` avec `i_plancher = 0 %`, `i_piege` ⚙️ ≈ 0,5 % (✅ ordre de grandeur Japon 1995 : 0,5 % ; 1999 : 0 %).
Quand `pass = 0` : le **taux n'agit plus** ; restent **QE**, **budget** et **anticipations** (✅ cours : forward guidance, LTRO, QE ; ✅ échec japonais si `πᵉ` ne bouge pas). En déflation anticipée (`πᵉ < 0`), `rᵉ > i` : le taux réel monte malgré `i = 0` (✅ cours).

### Monnaie, pénurie, écart de Keynes
**E9 — Théorie quantitative ✅ (Fisher 1911)** (niveau Allemagne)
`M·V = P·T`  ⇒ en log : `ΔlnP = ΔlnM + ΔlnV − ΔlnT`.
`ΔlnM = χ·def_État` (⚙️ : part du déficit financée par création monétaire ; **réparations = 80 % des recettes** ✅ donne `def_État`).
`V_t = V_0·exp(ν·max(0, πᵉ_m))` ⚙️ : **fuite devant la monnaie** ✅ (« la monnaie brûle les doigts », Couppey-Soubeyran). Monétisation `mon_t = exp(−ξ·max(0, π_m − π_seuil))` ⚙️ : quand `mon → 0`, **démonétisation** ✅ (troc) = défaite.

**E10 — Écart inflationniste ✅ (Keynes 1936)**
`D_t = Y_t − T_t − S_t`   ; `O_t = Y_t − G_t`   ; `écart_t = D_t − O_t`   ; `Δp_t = écart_t / O_t`
Départ (France 1945) : `Y = 6 000 ; G = 2 750 ; T = 1 400 ; S = 700 ⇒ O = 3 250, D = 3 900, écart = 650, Δp = +20 %` ✅.
Dynamique ⚙️ : la capacité civile `O` croît avec l'investissement de reconstruction **avec retard** (✅ « dépenses à effets productifs différés ») ; `Δp` s'applique **progressivement** (ajustement par les prix) sauf si `écart` est absorbé par l'**ajustement par les quantités** (✅ rationnement/épargne forcée).

**E11 — Blocage des prix ⇒ pénurie et marché noir ✅ (Dioclétien 301 ; Plan Barre 1976 ; Vranceanu & Guyot 2021 : « fausse bonne idée »)**
`π_obs = min(π_latent, plafond)` ; `S_t = S_{t−1} + σ·(π_latent − plafond)⁺ − σ_d·S_{t−1}` ⚙️ ; production `↓ γ_S·S` ; popularité `↓` ; **marché noir** = part de la demande servie hors prix officiel `= S/100` ⚙️ (visuel 3D : étals vides, files). À la levée du blocage, le **rattrapage** `π_latent` accumulé se libère (rebond d'inflation).

### Dette, compétitivité, mesure
**E12 — Dette publique/PIB (version complète) ✅/⚙️**
`d_t = d_{t−1} · (1 + i^d_t) / [ (1 + π_t)(1 + g_t) ] + def_t`
- `def_t` : **déficit primaire** (en % du PIB) ; `def_t = def_disc_t + ς·(−gap_t)` (⚙️ stabilisateurs automatiques ✅ qualitatif : recettes ↓ en récession).
- `i^d_t` : taux apparent sur la dette ⚙️ = moyenne lissée de `i` + **spread** (zone euro, E13).
- **Forme équivalente ✅** : `d_t = d_{t−1}·(1 + r_t)/(1 + g_t) + def_t` avec `r_t = (1 + i^d_t)/(1 + π_t) − 1` (taux réel **ex post** E5). Une relance budgétaire creuse donc `d` si `g` ne compense pas ; la déflation (`π < 0`) alourdit `d` ✅.
- Version mensuelle : `i, π, g` convertis en taux mensuels ; `def_m = def/12`.
**Dette privée réelle (entreprises) ✅ (effet boomerang de la désinflation, Fisher 1933)** : `D_priv_t = D_priv_{t−1}·(1 + i)/(1 + π) − profits_t`.

**E13 — Spread souverain ⚙️ (idée ✅ [D §3.3.3.2] : monter les taux accroît les écarts de taux entre pays hétérogènes)**
Zone euro : deux blocs `N` (peu endetté) et `S` (endetté). `spread_S = σ_0 + σ_1·max(0, d_S − d_seuil) + σ_2·max(0, i − i_neutre)·(d_S/100)` ; `i^d_S = i + spread_S`.

**E14 — Taux de change réel et régimes (Geerolf 2021 ✅ ; Ilzetzki, Reinhart & Rogoff 2019 ✅)**
**Convention de signe (obligatoire dans le code et la doc) :**
`q = e × P* / P`
- `e` = prix de **la devise étrangère exprimé en monnaie nationale** (↑ `e` = **dépréciation nominale** de la monnaie nationale) ;
- `P*` prix étrangers, `P` prix domestiques ;
- **↓ `q` = appréciation réelle = perte de compétitivité-prix** ; ↑ `q` = dépréciation réelle = gain de compétitivité ;
- variation : `Δ%q ≈ Δ%e + π* − π`.
**Changes fixes (Bretton Woods, étalon-or, SME) ✅** : `Δ%e = 0` ⇒ `Δ%q = π* − π` : toute inflation excédentaire **apprécie le taux réel** sans correction nominale ; la dévaluation externe est **verrouillée** (France 1983 : seule la « dévaluation interne » est possible).
**Changes flexibles ✅** : `Δ%e = φ·(π − π*)` avec `φ ∈ ]0 ; 1[` ⚙️ ≈ 0,4 ⇒ `Δ%q = −(1 − φ)·(π − π*)` : le change nominal se déprécie **mais moins que l'écart d'inflation** ⇒ appréciation **réelle** quand même (« surtout une appréciation du taux de change réel »).
**Séparation échangeables / non échangeables ⚙️ (structure ✅ Geerolf)** : poids `ω_T` ⚙️ 0,35 (échangeables), `ω_N = 1 − ω_T`.
- `π_N = πᵉ − α·(u − u*) + s` : **la courbe de Phillips tient pour les non-échangeables** (✅) ;
- `π_T = (1 − κ_T)·[πᵉ − α·(u − u*) + s] + κ_T·(π* + Δ%e)` : prix des échangeables **largement dictés par le marché mondial** ; `κ_T` ⚙️ = **0,2 en changes fixes** (courbe vérifiée ✅) et **0,7 en changes flexibles** (courbe qui **s'aplatit** pour les échangeables ✅ ; ouverture commerciale ↑ `κ_T` ✅ « pression des importations à bas prix »).
- `π = ω_N·π_N + ω_T·π_T` ⇒ **pente agrégée** `α·(ω_N + ω_T·(1 − κ_T))` : elle baisse quand l'ouverture ou la flexibilité du change augmente.
- **Détournement de la demande** (changes flexibles uniquement ✅ « une partie de la demande se dirige vers les produits étrangers ») : terme `h·(q/q_0 − 1)` de E6, avec `h = h_flex` ⚙️ > 0 en flexible, `h = 0` en fixe.
- **Solde commercial** ⚙️ (✅ §3.1.2.3 : compétitivité-prix) : `B_t = B_0 + θ·(q_t/q_0 − 1)·X_0 − μ·gap_t + hors-prix_t` (`hors-prix` : qualité/rareté ✅ Allemagne).
- **Dilemme chômage/compétitivité ✅ (Ilzetzki et al. 2019)** : la relance budgétaire (`def ↑`) fait baisser `u` **sans** hausse notable de `π` quand `κ_T` est élevé, mais déplace la production vers les non-échangeables (`ω_T ↓` à terme ⚙️) : `B` se dégrade, l'industrie recule.
> **Ambiguïté signalée** (voir `cours-phillips.md` §5) : l'illustration 6 du cours parle d'« aplatissement en changes fixes », le texte dit « vérifiée en changes fixes, perdue pour les échangeables en changes flexibles ». Le moteur applique le **texte**.

### Popularité, mesure, score
**E15 — Popularité ⚙️**
`Δpop_t = − a_π·π_per⁺ − a_u·(u − u_réf)⁺ − a_S·S − a_s·|π − πᵉ|_surprise + bonus_quiz + bonus_événements`
La colère suit l'inflation **perçue** (✅ achats fréquents), pas l'IPC.

**E16 — Inflation mesurée vs perçue ✅ (concepts) / ⚙️ (coefficients)**
`π_mes = π_vraie + β_sub + β_qual` (✅ l'IPC **surestime** : substitution, qualité non captée)
`π_per = π_mes + γ·(π_fréquents − π_mes) + β_perçu` (✅ ménages : sur-pondèrent les achats **fréquents** — baguette — et sous-estiment la qualité)
La carte *Panier Laspeyres — INSEE* révèle l'écart et applique `Δpop ≥ 0` pendant ⚙️ 3 mois.

**E17 — Ratio de sacrifice ✅ (d'Arvisenet 2014)**
`RS_production = Σ gap⁻ / Δπ` ; `RS_chômage = Σ (u − u*)⁺ / Δπ`, avec `Δπ` = recul de l'inflation (en points).
Référence ✅ **Volcker** : `12,5 / 11 = 1,14` et `7,8 / 11 = 0,71`.

**E18 — Score ⚙️**
`score = base_niveau × bonus_temps × bonus_sacrifice × (1 + bonus_quiz) × mult_difficulté`
`bonus_sacrifice = clamp(RS_réf / RS_joueur, 0,5 ; 2,0)` (niveaux de désinflation : États-Unis, France 1983) ; `mult_difficulté` : ×1 normal, **×1,5 « Lucas »** (anticipations rationnelles, `λ = 1`), ×2 « Lucas + chocs aléatoires à graine fixe ».

---

## 3. Règles communes (tous niveaux)

- **Défaites** (✅ consigne produit) : `pop = 0` (grève générale / renversement) ; **hyperinflation incontrôlée** (`π_m` > seuil du niveau ⚙️ pendant 3 mois, ou `mon < 10 %`) ; **défaut de dette / crise bancaire** (`d` ou `spread` > seuil ⚙️) ; **date limite dépassée** (fin de niveau sans objectif atteint).
- **Anti-exploit** : chaque levier a des rendements décroissants et au moins un effet secondaire (§6). Aucun niveau ne se gagne avec un seul levier.
- **« Conseil de crise »** : quiz (1 question, 3 choix, feedback 1 ligne avec auteur et date) déclenché par toute **alerte critique** et **tous les 6 mois de jeu** ; bonne réponse ⇒ carte tirée dans le pool du niveau ; mauvaise ⇒ rien (jamais de pénalité cachée).
- **Cartes « sorts »** : 1 à 3 emplacements actifs selon le niveau (⚙️ 1 au Tuto/N1, 2 de N2 à N4, 3 à partir de N5).
- **Écran de rebirth** : 3 puces factuelles max (auteur + date), **graphique** joueur vs trajectoire de référence du niveau (§5), multiplicateur de score, boutons *Niveau suivant* / *Mode difficile*.
- **Replay d'échec** : à la défaite, replay accéléré avec la **cause** en une image (ex. « πᵉ jamais cassé », « pénurie rouge », « spread »).

### Catalogue des cartes « sorts » (pool par niveau en §4)
| Id | Carte | Source | Effet | Durée / coût |
|---|---|---|---|---|
| C1 | **Règle crédible** | Kydland & Prescott (1977) ✅ | `C → 1`, ancre `πᵉ` sur la cible | **6 mois** ✅ ; ⚙️ rend la politique rigide (choc subi sans réponse discrétionnaire) |
| C2 | **Édit du maximum** | Dioclétien (301) ✅ | gèle les prix (E11) | **3 mois** ✅ ; `S ↑↑` (pénurie rouge), rattrapage à la levée |
| C3 | **Plan Dawes** | (1924) ✅ | allège la contrainte des réparations (`def_État ↓`) | ⚙️ 12 mois |
| C4 | **Choc de productivité** | Bordo & Filardo (2005) ✅ | « bonne » déflation : `π ↓`, `g ↑` | ⚙️ 6 mois ; piège au Japon (`πᵉ ↓`) |
| C5 | **PEPP / LTRO** | BCE ✅ | injecte de la liquidité **même en trappe** (`d_QE ↑`, spread ↓) | ⚙️ 9 mois ; bilan BC ↑ |
| C6 | **Panier Laspeyres** | INSEE ✅ | révèle `π_mes`/`π_core`/`π_per`, calme la colère | ⚙️ 3 mois |
| C7 | **Rentenmark** | ✅ (monnaie « gagée fictivement » ; la date 1923 n'est **pas** dans le cours) | stoppe la fuite `V` **si** `def_État` est sous le seuil | ⚙️ ; échoue sinon |
| C8 | **Désindexation** | Mauroy (1983) ✅ | `ι ↓` fortement | ⚙️ permanent ; `pop ↓`, `RS ↑` |
| C9 | **Forward guidance** | banques centrales ✅ (engagement de taux bas à long terme) | remonte `πᵉ` / baisse la prime de terme en trappe | ⚙️ 12 mois ; crédibilité requise |
| C10 | **Chèque énergie 100 €** | (2021) ✅ | transfert ciblé : `pop ↑` sans `D ↑` globale | ⚙️ ; coût `def` |
| C11 | **Plan Barre** | (1976-78) ✅ | blocage prix + rigueur combinés | ⚙️ ; effets E11 |
| C12 | **Lois Hartz** | (2003/04) ✅ | modération salariale (`q ↑`, `π ↓`, `u ↑`) | ⚙️ ; piège en lowflation |

---

## 4. Les 8 niveaux

Chaque fiche : **époque/décor**, **faits du cours**, **état initial**, **leviers**, **mécanique unique**, **chocs scriptés**, **victoire / défaite**, **badges-auteurs** (2-3 mots), **courbe de référence** et **cartes**. Les seuils chiffrés sont ⚙️ sauf mention contraire.

**Groupes de leviers** (toujours dans cet ordre en bas du HUD) : *Monétaire* · *Budgétaire* · *Travail/Salaires* · *Structurel*.

### Tuto — Rome, 301-307 ap. J.-C.
- **Décor** : forum, colonnes, étals, atelier de frappe ; lumière chaude pastel.
- **Faits ✅** : crise du IIIe s., raréfaction or/argent, **fuite devant la monnaie**, mauvaise monnaie (cuivre, étain, plomb) ; **301 Dioclétien : édit du maximum, peine de mort** ; **306-337 Constantin : réforme monétaire** (or et argent).
- **Variables** : indice des prix `P` (affiché en indice), `confiance` `[0 ; 100]` (⚙️ = `1 − dépréciation perçue`), `teneur_métal` `[0 ; 1]` ⚙️, `S` (E11), `pop`.
- **État initial ⚙️** : `teneur = 0,3`, `confiance = 25`, `S = 10`, `pop = 50`.
- **3 étapes guidées** : (1) **bloquer les prix** (Édit du maximum) → on **voit** étals vides, files, marché noir ⇒ `pop ↓` ; (2) **lever l'édit** et laisser les prix se réajuster ; (3) **réforme monétaire de Constantin** : frapper des espèces or et argent ⇒ `teneur ↑`, `confiance ↑`.
- **Apprentissage UI** : barre de date (Play/Pause, 1x/2x/3x), un levier par groupe, un tooltip, un quiz.
- **Leviers** : Monétaire `Constantin · or` ; Budgétaire `Armée · solde` (⚙️ finance l'effort de guerre, `def ↑`) ; Travail `Dioclétien · 301` ; Structurel *(verrouillé)*.
- **Victoire** : `confiance ≥ 70` ET `S ≤ 20` avant **déc. 307**. **Défaite douce** (rejouable immédiatement, sans pénalité) : `pop = 0` ou fin du temps.
- **Mécanique unique** : *bloquer les prix crée pénuries et marché noir* (E11).
- **Référence rebirth** : aucune série ✅ (le cours ne donne que 301 et 306-337) ; graphique = ligne du joueur + deux repères **301** et **306**.
- **Cartes** : C2 (obligatoire, piège pédagogique).

### Niveau 1 — Allemagne, 1922-1924
- **Décor** : usines sombres, brouettes de billets ; ciel gris.
- **Faits ✅** : guerre financée par émission et dette ; **réparations = 80 % des revenus de l'État** ; autorités « laissent filer » l'inflation ; spéculation contre le mark ; **M : 81 Mds (fin 1920) → 116 000 Mds (mi-1923)** ; **1 $ = 4 200 Mds de marks (nov. 1923)** vs **60 (1921)** vs **4,2 (1914)** ; **1 kg de pain = 600 Mds de marks** ; **plans Dawes (rééchelonnement)**, **Rentenmark** « gagé fictivement » puis **Reichsmark-or (août 1924)** ; prix baissent début 1924 ; années 1924-29 de prospérité.
- **Période** : janv. 1922 → déc. 1924 (36 mois) ⚙️ (le cours ne dit pas quand commence l'inflation « hyper ») ; repères ✅ : 1914, fin 1920, 1921, mi-1923, nov. 1923, début 1924, août 1924.
- **État initial ⚙️** : `P = 100` (base), `π_m = 8 %/mois`, `πᵉ_m = 8 %`, `V = 1`, `mon = 0,9`, `def_État = 80 %` des recettes ✅ (paramètre de réparations), `C = 0,15`, `pop = 45`, `u = 5 %`.
- **Leviers** : Monétaire `Taux · escompte` (efficacité réduite : `pass × (1 − fuite)`), `Fisher · M·V` (arrêter l'émission), `Rentenmark · gage` (carte C7), `Reichsmark · or` (verrouillé tant que C7 non joué **et** `def_État < seuil`) ; Budgétaire `Dawes · 1924` (rééchelonnement), `Austérité · budget` ; Travail `Salaires · indexés` ; Structurel `Confiance · possédants` (⚙️, représente le retrait du soutien aux spéculateurs ✅ — le cours cite aussi le retrait des socialistes du gouvernement ; le jeu le modélise comme **gain de confiance des possédants**, sans levier politique).
- **Mécanique unique** : **monter les taux seul ne marche pas** : tant que `πᵉ` et `def_État` n'ont pas été cassés, `V` s'emballe (E9) et l'effet taux est annulé par la fuite devant la monnaie. Il faut **séquencer** : (a) Dawes (réduit `def_État`), (b) arrêter la monétisation, (c) nouvelle monnaie gagée (C7) puis Reichsmark-or (ancre).
- **Chocs scriptés** : ⚙️ spéculation contre le mark à date fixe si `confiance possédants < seuil` ; **aucun choc inventé historiquement**.
- **Victoire** : `π_m ≤ 1 %/mois` pendant 6 mois, **Reichsmark-or activé**, `pop ≥ 20`, avant **déc. 1924**.
- **Défaite** : `mon < 10 %` (démonétisation ✅ troc), `pop = 0`, `π_m > 300 %/mois` ⚙️ ×3 mois, fin 1924 sans ancre.
- **Badges** : Monétaire `Taux · escompte`, `Fisher · M·V`, `Rentenmark · gage`, `Reichsmark · or` ; Budgétaire `Dawes · 1924`, `Réparations · 80 %` ; Travail `Salaires · indexés` ; Structurel `Confiance · possédants`.
- **Référence rebirth** (échelle log, marqueurs ✅) : **4,2 (1914)**, **60 (1921)**, **4 200 Mds (nov. 1923)** marks par dollar ; **M 81 Mds → 116 000 Mds** ; **pain 600 Mds** ; marqueur **août 1924 = Reichsmark**. *(Pas de série mensuelle : le graphique de Bresciani-Turroni n'est pas numérisé.)*
- **Cartes** : C3, C7, C2 (piège : bloquer les prix aggrave la pénurie).
- **Visuels** : `V` visible (vitesse des brouettes), prix qui changent à l'écran, files devant les boulangeries.

### Niveau 2 — France, 1945-1948
- **Décor** : ruines, grues, rationnement ; ciel poussiéreux.
- **Faits ✅** : pénurie de l'offre (destructions, tribut à l'Allemagne nazie) ; désir de consommer ; **exemple de Keynes** : `Y = 6 000, G = 2 750, T = 1 400, S = 700 ⇒ O = 3 250, D = 3 900, écart = 650, Δp = 20 %` ; **ajustement par les quantités** possible ; **Marczewski** : canal salaire-consommation ≈ la moitié de l'écart ; dépenses à effets productifs différés.
- **Période** : janv. 1945 → déc. 1948 ⚙️.
- **État initial** : `Y = 6 000 ; G = 2 750 ; T = 1 400 ; S = 700` (✅ unités du cours) ⇒ écart 650 ; `π = 0 %`, `πᵉ = 5 %` ⚙️ ; `pop = 55`.
- **Leviers** : Monétaire `Épargne · forcée` (⚙️ ajustement par les quantités) ; Budgétaire `Keynes · relance` (G ↑), `Impôts · T` (T ↑), `Appel · épargne` (S ↑) ; Travail `Salaires · gel` ; Structurel `Reconstruction · offre` (investissement ⇒ O ↑ avec retard), `Rationnement · tickets`.
- **Mécanique unique** : tant que l'offre est contrainte (`écart > 0`), **injecter de la demande** (G ↑ ou T ↓) alimente **uniquement les prix** (E10). La seule sortie : `O ↑` (reconstruction, long) ET/OU `D ↓` (T ↑, S ↑).
- **Victoire** : `écart ≤ 5 % de O` ET `π ≤ 25 %/an` ⚙️ pendant 6 mois ET `pop ≥ 20`, avant **déc. 1948**.
- **Défaite** : `π ≥ 60 %/an` ⚙️ ×3 mois (flambée), `pop = 0`, fin 1948 sans objectif.
- **Badges** : `Keynes · relance`, `Keynes · fiscalité`, `Marczewski · salaires`, `Reconstruction · offre`.
- **Référence rebirth** : **trajectoire théorique du cours** (pas de série historique) : écart 650 → 0 ; `Δp = +20 %` si tout est absorbé par les prix ; part « salaire-consommation » ≈ 50 % ✅.
- **Cartes** : C6, C2 (piège).

### Niveau 3 — Royaume-Uni, 1958-1968
- **Décor** : quartier victorien clair (style maquette de référence), Bretton Woods ; lumière douce.
- **Faits ✅** : **Phillips 1958** (R.-U., 1861-1957) ; **Lipsey 1960**, **Samuelson & Solow 1960** ; NAWRU/NAIRU ; **exemple du cours : `ẇ = 2,6 %` ↔ `u = 3,5 %` = productivité ⇒ pas d'inflation** ; changes fixes **Bretton Woods** (Phillips vérifiée ✅) ; **compromis fordiste** (Boyer & Mistral 1978) ; inflation rampante ≈ 3 %/an ; **moyennes OCDE R.-U. : 3,4 % (1953-59), 3,7 % (1960-68)** ✅.
- **Période** : janv. 1958 → déc. 1968 (132 mois) ⚙️.
- **État initial ⚙️** : `u* = 3,5 %` (exemple du cours), `prod = 2,6 %` (idem), `u = 4,5 %`, `ι = 0,8`, `π = 3,4 %` (repère 1953-59 ✅), `πᵉ = 3,4 %`, `C = 0,5`, `α = 1,0`, `pop = 55`.
- **Leviers** : Monétaire `Taux · bancaire` ; Budgétaire `Keynes · relance`, `Rigueur · budget` ; Travail `Négociation · salaires` (norme `ẇ` vs `prod`), `Plafond · salaires` ; Structurel `Productivité · investissement`.
- **Mécanique unique** : **arbitrage keynésien pur** : `u ↓ ⇒ π ↑` (E3) ; si `ẇ > prod`, `coûts ↑` ⇒ spirale (`ι` élevé). Changes fixes ⇒ `q` s'apprécie si `π > π*` (E14) ⇒ `B ↓` : pas de relance infinie.
- **Victoire** : sur les **24 derniers mois** avant déc. 1968 : `u ≤ 4,0 %` ET `π ≤ 4,5 %` ET `ι·pass-through < 1` (pas de spirale).
- **Défaite** : `pop = 0` ; `π ≥ 10 %/an` ⚙️ ×6 mois (spirale) ; `u ≥ 8 %` ⚙️ ×12 mois (✅ armée de réserve → pouvoir de négociation nul) ; fin 1968 sans objectif.
- **Badges** : `Phillips · 1958`, `Samuelson · arbitrage`, `Boyer · compromis`, `Baumol · coûts`.
- **Référence rebirth** : **repères horizontaux ✅ 3,4 % (1953-59) et 3,7 % (1960-68)** (indicatifs, **aucune série annuelle**) ; forme de la courbe de Phillips 1861-1957 (illustration 1) ; NAIRU `3,5 %` (exemple).
- **Cartes** : C6, C1.

### Niveau 4 — États-Unis, 1979-1983
- **Décor** : grands axes, Eccles Building (Fed), fermiers en tracteurs ; ciel de fin d'été.
- **Faits ✅** : chocs pétroliers (**×4 en 1973-74 ; ×3 en 1979**), baril **≈ 13 $ (fin 1978) → ≈ 35 $ (début 1981)** ; **Phelps 1967, Friedman 1968, Lucas 1972/1976** ; **Volcker, président de la Fed à partir de 1979** ; inflation **14,3 % (T1 1980) → 3,3 % (T4 1983) = −11 pts** ; **récession 1982-83** ; chômage **6 % (fin 1979) → 10,7 % (fin 1983) → 8,5 % (fin 1984)** ; écarts cumulés **12,5 (production)** et **7,8 (chômage)** ⇒ **RS = 1,14 et 0,71** ; **fermiers bloquent la Fed (C Street NW, Eccles Building)** ; dollar ↑ ⇒ dette des PED ⇒ **Mexique 1982**.
- **Période** : intro **1979** (arrivée de Volcker), **jeu : janv. 1980 → déc. 1983** (48 mois) ⚙️ afin de partir d'un chiffre ✅ (T1 1980 : 14,3 %).
- **État initial** : `π = 14,3 %` ✅, `πᵉ = 12 %` ⚙️, `u = 6 %` ✅ (fin 1979), `u* = 6 %` ⚙️, `i = 12 %` ⚙️, `C = 0,2`, `pop = 55`, `α = 0,5`, `L = 9 mois` ⚙️, `λ = 0,25/trim`.
- **Leviers** : Monétaire `Volcker · 1979` (taux), `Kydland · règle` (carte C1 / levier de règle) ; Budgétaire `Rigueur · budget`, `Keynes · relance` ; Travail `Négociation · salaires` ; Structurel `Offre · productivité`.
- **Mécanique unique** : **délai d'action des taux ⚙️ (6-12 mois)** + **manifestation de tracteurs** devant la Fed quand `pop` des secteurs taux-sensibles (construction, agriculture ✅) passe sous seuil ⇒ **événement** : `pop ↓` ; **effet domino ✅** : `i ↑ ⇒ dollar ↑ ⇒ dette PED` ⇒ événement **Mexique 1982** (date ✅) : `g ↓`, `pop ↓` si `i` reste très haut.
- **Victoire** : `π ≤ 4 %` (cible ⚙️ 3-4 %, cohérente avec le 3,3 % ✅) **à déc. 1983** ET `pop ≥ 15` (« sans tomber à 0 % »).
- **Défaite** : `pop = 0` (révolte), `π > 18 %` ⚙️ ×6 mois (anticipations perdues), `u ≥ 14 %` ⚙️, fin 1983 sans objectif.
- **Badges** : `Volcker · 1979`, `Phelps · anticipations`, `Lucas · surprise`, `Kydland · règle`.
- **Référence rebirth ✅** : `π` : 14,3 (T1 1980) → 3,3 (T4 1983) ; `u` : 6 (fin 1979), 10,7 (fin 1983), 8,5 (fin 1984, prolongement affiché) ; **RS historique 1,14 et 0,71** ; comparaison avec **ton RS**.
- **Cartes** : C1, C6. Mode difficile : Lucas (E2′).

### Niveau 5 — France, 1983-1993
- **Décor** : port industriel, grues d'export, bureau du SME ; lumière de fin d'après-midi.
- **Faits ✅** : **Mauroy 1983** désinflation compétitive, **SME** (pas de dévaluation externe ⇒ dévaluation interne), **4 étapes** (monétaire restrictive ; budgétaire moins expansionniste ; ralentir les coûts/**désindexation** ; structurel : flexibilité, concurrence) ; **inflation 13,5 % (1980) → 5 % (1985) → < 3 % depuis 1986** ; **solde commercial −14,3 Mds€ (1982)**, se dégrade 1983-1991, s'améliore dès **1991**, **excédent en 1993**, pic **+23,1 Mds€ (1997)** ; **effet boomerang** : dette des entreprises ↑ ; investissement **+9,6 % en 1988** ; épargne ↑ après 1987 ; **Geerolf 2021**, **Ilzetzki, Reinhart & Rogoff 2019**.
- **Période** : janv. 1983 → déc. 1993 (132 mois) ⚙️.
- **État initial** : `π = 12 %` ⚙️ (≈ 13,5 % en 1980 ✅, légèrement réduit), `πᵉ = 10 %` ⚙️, `u = 8 %` ⚙️ (**aucune donnée chiffrée de chômage français dans le cours**), `B = −14,3` ✅ (valeur 1982, dernière connue), `ι = 0,9`, `D_priv` élevée ⚙️, `régime = fixe (SME)`, `C = 0,3`, `pop = 50`, `α = 0,5`.
- **Leviers** : Monétaire `Mauroy · monétaire` ; Budgétaire `Mauroy · budget` ; Travail `Mauroy · désindex.` ; Structurel `Mauroy · concurrence` — **il faut jouer les 4**, chacun renforçant les autres (synergies ⚙️) ; Structurel `Geerolf · taux réel` (bascule d'affichage fixe/flexible, sans effet sur le régime) ; **verrouillé** : `Dévaluation · externe` (impossible dans le SME ✅).
- **Mécanique unique** : arbitrage **inflation / compétitivité** (échangeables / non échangeables, E14) ; la **désinflation alourdit la dette réelle** des entreprises (E12 `D_priv`) ⇒ faillites, chômage ; **effet retardé sur `B`** (dégradation avant amélioration ✅).
- **Victoire** : `B ≥ 0` à **déc. 1993** ✅ (« excédentaire en 1993 ») ET `u ≤ 12 %` ⚙️ ET `π ≤ 3 %` ET **aucune sortie du SME** (pas de dévaluation).
- **Défaite** : `pop = 0` ; `u ≥ 14 %` ⚙️ ×12 mois ; faillites en chaîne (`D_priv` > seuil ⚙️) ; tentative de dévaluation = défaite.
- **Badges** : `Mauroy · monétaire`, `Mauroy · budget`, `Mauroy · désindex.`, `Mauroy · concurrence`, `Geerolf · taux réel`, `Hartz · 2003` (carte).
- **Référence rebirth ✅** : `π` 13,5 (1980) → 5 (1985) → < 3 (depuis 1986) ; `B` : −14,3 (1982), dégradation 1983-91, **> 0 en 1993**, (prolongement) +23,1 (1997).
- **Cartes** : C8, C11, C6.

### Niveau 6 — Japon, 1991-2016
- **Décor** : ville moderne teintée bleutée/glacée, banques figées.
- **Faits ✅** : **Nikkei −60 % (1991-1993)** ; engrenage déflationniste mi-1990s ; taux **0,5 % (1995) → 0 % (1999)** ; prix en baisse **7 années (1998-2004)** ; **déflation cumulée de 18 % (1997-2012)** ; inflation max **1,8 % (1997)** ; dette publique **75 % (1992) → 150 % (2002) → 250 % (2015)** ; **trappe à liquidité** (Keynes 1936) ; **Fisher 1933, Minsky 1982** (déflation par la dette) ; **Bordo & Filardo 2005** (Good/Bad/Ugly) ; **Abenomics (2012)** : 3 flèches, **base monétaire ×3 (2010-2015)** ; **2016 : croissance 1 %, inflation −0,1 %** ; l'échec tient aux **anticipations** et aux **salaires réels** qui n'augmentent pas.
- **Période** : janv. 1991 → déc. 2016 (312 mois) ⚙️ ; vitesse par défaut 3x conseillée ; jalons ✅ 1991-93 (krach), 1995, 1997, 1998-2004, 2012.
- **État initial ⚙️** : `π = 2,5 %` ⚙️, `πᵉ = 2 %`, `u = 2,5 %` ⚙️, `i = 6 %` ⚙️ ; `d = 75 %` ✅ (1992), choc de krach `z = −` à T+1 mois ✅ (date), `C = 0,5`, `pop = 60`.
- **Leviers** : Monétaire `Taux · 0 %` (E8 : inefficace sous `i_piege`), `QE · bilan`, `Forward · guidance` (C9) ; Budgétaire `Keynes · relance` (⇒ `d ↑`, E12), `Abe · budget` ; Travail `Salaires · partage VA` (levier de **hausse des salaires**, c'est ce qui manque ✅) ; Structurel `Abe · 3e flèche`, `Banques · recapitalisation` ⚙️ (fonds propres ✅ « difficultés à conserver leurs fonds propres »).
- **Mécanique unique** : **trappe à liquidité** — `pass(i) → 0` ; `πᵉ` collé sous 0 (`πᵉ` « sticky » ⚙️) ; une relance seule creuse `d` ; il faut **combiner QE + budget + ancrage des anticipations + salaires**.
- **Badge d'état « Good / Bad / Ugly » ✅ (Bordo & Filardo)** : `π < 0` & `g ≥ g_pot` = *Good* ; `π < 0` & `gap < 0` = *Bad* ; `π ≪ 0` & `gap ≪ 0` = *Ugly*.
- **Victoire** : **`π ≥ 1 %` pendant 12 mois consécutifs** ⚙️ ET **`πᵉ > 0`** ET **crédit** (⚙️ `crédit_réel` en croissance) ET **`d ≤ 300 %`** ⚙️ (pas de faillite souveraine) à **déc. 2016** au plus tard.
- **Défaite** : `d ≥ 350 %` ⚙️ (défaut souverain) ; `pop = 0` ; déflation *Ugly* ×12 mois ; fin 2016 sans objectif.
- **Note de fidélité ✅** : **rejouer l'histoire à l'identique (Abenomics sans ancrage ni salaires) échoue** (`π = −0,1 %` en 2016 ✅). Le **test anti-exploit** vérifie donc deux choses : « historique pur = échec **de peu** » et « historique + ancrage des anticipations + salaires = victoire tendue ».
- **Badges** : `Keynes · trappe`, `QE · bilan`, `Fisher · dette`, `Abe · 3 flèches`.
- **Référence rebirth ✅** : prix en baisse **1998-2004** ; **−18 % cumulés 1997-2012** ; taux **0,5 % (1995)**, **0 % (1999)** ; `d` : **75 / 150 / 250 %** (1992 / 2002 / 2015) ; `π` max 1,8 (1997), **−0,1 (2016)**, croissance 1 % (2016) ; **base monétaire ×3 (2010-2015)**.
- **Cartes** : C5, C9, C4 (piège), C6.

### Niveau 7 — Zone euro, 2015-2023
- **Décor** : tours vitrées, cargos, centrales, éoliennes ; lumière claire.
- **Faits ✅** : **lowflation** (FMI 2014 ; **≈ 0,1 % en 2015** 📈) ; **LTRO 3 ans** (1 100 Mds€ en 2011-12), **TLTRO** assouplies (**12 mars**, **30 avril**), garanties (**7 avril**), **PEPP porté à 1 350 Mds€ (4 juin)** ; **BC = assureur en dernier ressort (Artus 2020)** ; **NGEU 672,5 Mds€** (+ **47,5 React-EU**) ; **France Relance 100 Mds€** ; épargne de précaution (**157 Mds€**) ; inflation France **0,0 % (déc. 2020) → 2,1 % (sept. 2021)** ; zone € **3 % (août 2021)** ; **États-Unis 9,1 % (juin 2022)** ; **pic France 6,3 % (avril)** ; **Lagarde** (choc transitoire), **Boyer 2022** (chaînes de valeur, pénuries), **Couppey-Soubeyran 2022** (limites des taux, transition écologique) ; **dilemme BCE : monter les taux accroît les écarts de taux entre pays hétérogènes** ; **IRA 430 Mds$** ; Fed **5,25-5,5 %** ; croissance BCE **0,7 % (2023), 1 % (2024), 1,5 % (2025)** ; Blanchard : cible à 3 %.
- **Période** : janv. 2015 → déc. 2023 (108 mois) ⚙️.
- **État initial** : `π = 0,1 %` (📈 2015), `π_core = 0,6 %` ⚙️, `πᵉ = 0,5 %` ⚙️, `i = 0 %` ✅ (trappe/lowflation), deux blocs `N`/`S` avec `d_N = 60 %`, `d_S = 110 %` ⚙️, `u = 10 %` ⚙️, `s = 0`, `C = 0,6`, `pop = 55`.
- **Leviers** : Monétaire `Taux · BCE`, `LTRO · 3 ans`, `QE · bilan`, `PEPP · urgence` (C5), `Lagarde · patience` (⚙️ attendre) ; Budgétaire `NGEU · relance`, `Chèque · énergie` (C10), `Bouclier · tarifaire` ⚙️ ; Travail `Salaires · indexés` ; Structurel `Boyer · chaînes` (réduit `s` à long terme), `Couppey · transition` (réduit la **volatilité** de `s` ✅).
- **Mécanique unique** : **choc d'offre importé ⚙️ (dates ✅ : repli 2020, rebond 2021, pic 2022)** que **les taux ne réparent pas** ; **monter les taux trop vite** : `gap ↓`, **`spread_S ↑`** (E13) **sans** réparer chaînes de valeur ni énergie ✅. Seuls les leviers structurels réduisent `s` (lents).
- **Victoire** : **`π_core ∈ [1,5 % ; 2,5 %]`** ⚙️ (« autour de 2 % ») pendant 12 mois ET `gap ≥ −2 %` ⚙️ ET `spread_S ≤ 300 pb` ⚙️ ET `pop ≥ 25`, **à déc. 2023** au plus tard.
- **Défaite** : crise de dette souveraine (`spread_S ≥ 600 pb` ⚙️), récession profonde (`gap ≤ −5 %` ⚙️ ×6 mois), `pop = 0`, hyperinflation (`π ≥ 20 %`).
- **Badges** : `Lagarde · transitoire`, `Boyer · chaînes`, `Artus · assureur`, `Couppey · transition`, `LTRO · 3 ans`, `PEPP · 1 350 Mds`.
- **Référence rebirth ✅/📈** : zone € 2008-2019 (📈 : 3,7 / 1,0 / 2,1 / 3,1 / 2,6 / 1,5 / 0,6 / **0,1** / 0,2 / 1,7 / 1,9 / 1,5) ; France 0,0 (déc. 2020), 2,1 (sept. 2021), 2,6 (oct. 2021) ; zone € 3 (août 2021) ; **États-Unis 9,1 (juin 2022)**, 3,7 (août 2023) ; **repères** : cible 2 %, Fed 5,25-5,5 (2023).
- **Cartes** : C5, C9, C10, C12 (piège), C1, C6.

---

## 5. Badges-auteurs : charte
- **2 à 3 mots maximum**, format `Auteur · mot-clé` (ex. `Volcker · 1979`, `Mauroy · désindex.`, `Keynes · relance`, `QE · bilan`).
- Chaque badge cite un **auteur/une institution présents dans le cours** et, si possible, une date du cours. **Jamais de date ajoutée de l'extérieur.** (Ex. : « Rentenmark » sans date, car le cours ne la donne pas.)
- **Tooltip court** (survol / appui long) : formule + une ligne. Exemple `Volcker · 1979` → `r = (1+i)/(1+π) − 1 ; but : casser πᵉ`.
- Les chiffres ⚙️ **n'apparaissent jamais** dans un tooltip.

## 6. Tests anti-exploit attendus (`src/engine/__tests__/`)
Pour **chaque niveau** (graine fixe) :
1. **Ne rien faire ⇒ défaite** (aucun levier, aucune carte).
2. **Spammer un seul levier au maximum ⇒ défaite** (pour **chacun** des leviers du niveau, y compris Édit du maximum ou taux directeur).
3. **Stratégie « cours » ⇒ victoire tendue** : ~~marge de victoire entre ⚙️ 3 % et 15 % de l'objectif~~ → **définition retenue à l'étape 2 (§8)** : la stratégie du cours **gagne** ET une **variante dégradée** (une étape du cours en moins) **perd** (ni victoire triviale, ni impossible).
   - Allemagne : Dawes → arrêt de l'émission → Rentenmark → Reichsmark-or.
   - France 1945 : reconstruction + T ↑ + S ↑, sans relance.
   - R.-U. : relance modérée avec norme salariale `ẇ ≈ prod`.
   - États-Unis : hausse forte des taux, maintien en 1982, détente en 1983, acceptation du sacrifice.
   - France 1983 : 4 étapes de Mauroy dans l'ordre, sans dévaluation.
   - Japon : **historique pur = échec de peu** ; **historique + ancrage + salaires = victoire tendue**.
   - Zone euro : LTRO/PEPP en 2020, patience en 2021, resserrement **graduel** en 2022-23, leviers structurels.
4. **Déterminisme** : deux exécutions avec la même graine donnent la même trajectoire (octet pour octet).
5. **Invariants** : `pop ∈ [0 ; 100]`, `C ∈ [0 ; 1]`, aucun `NaN`/`Infinity`, `d ≥ 0`.
6. **Distinction `rᵉ` / `r`** : un test vérifie que la demande dépend de `rᵉ` et la dette de `r` (changer `πᵉ` à `π` constant ne modifie pas `d`).
7. **Geerolf** : en changes fixes, un différentiel d'inflation positif fait baisser `q` à `e` constant ; en flexibles, `q` baisse **moins** (`φ`) mais baisse ; la pente agrégée baisse quand `κ_T` augmente.

## 7. Récapitulatif des paramètres ⚙️ globaux (valeurs initiales)
| Paramètre | Valeur | Remarque |
|---|---|---|
| `λ` (adaptation) | 0,25 / trimestre | E1 |
| `α` (pente Phillips) | 1,0 jusqu'à 1983 (R.-U., États-Unis) ; 0,5 ensuite | 0,5 ✅ ordre de grandeur ; États-Unis : 1,0 (fiche : 0,5), voir §8 |
| `L` (retard des taux) | 6-12 mois (9 par défaut) | |
| `κ` (chômage/gap) | 0,4 (États-Unis : 0,6) | voir §8 |
| `φ` (pass-through change) | 0,4 | |
| `ω_T` | 0,35 | |
| `κ_T` | 0,2 fixe / 0,7 flexible | |
| `κ_w` | 0,5 | ✅ « la moitié » (Marczewski) |
| `i_piege` | 0,5 % | ✅ ordre de grandeur Japon 1995 |
| Vitesse 1x/2x/3x | 1/2/4 pas par seconde | |

---

## 8. Calibrage de l'étape 2 — écarts par rapport aux fiches (tous ⚙️ sauf mention)

> Valeurs exactes : `src/engine/params/*.ts`. Aucun de ces chiffres n'est affiché comme venant du cours.

### 8.1 Écarts transversaux
| Sujet | Fiche (§2-§6) | Moteur (étape 2) | Raison |
|---|---|---|---|
| Ancrage de `πᵉ` (E1) | `πᵉ ← (1 − C)·πᵉ + C·π_cible` (instantané) | rappel **mensuel** `πᵉ += clamp01(pull·C)·(π_cible − πᵉ)`, `pull` par niveau (É.-U. 0,03 ; F 1983 0,05 ; Japon 0,01 ; zone € 0,02 ; Allemagne 0,3 après Rentenmark) | la forme instantanée cassait toute inflation en un mois dès `C ≈ 0,5` |
| Mode Lucas (E2′) | `λ = 1`, `u − u* = −β·(π − πᵉ)` | surprise **de demande** : `surprise = 0,5·surprise₋₁ + (pression − pression anticipée avec les leviers du mois précédent)` ; `u = u* − κ·surprise` ; la pression anticipée passe dans `πᵉ` (`+ α·κ·pression_ant/12`) | même idée ✅ (seules les surprises comptent), sans boucle simultanée π ↔ πᵉ |
| Mode Lucas — niveaux | tous | **R.-U., É.-U., F 1983, Japon, zone €** ; Rome, Allemagne, France 1945 : `MODE_NOT_APPLICABLE` (pas de courbe de Phillips) | |
| Trappe (E6/E8) | `−b·(rᵉ − r*)·pass(i)` | `rᵉ > r*` : `−b·(rᵉ − r*)` **sans** `pass` ; `rᵉ < r*` : `−b·pass·(rᵉ − r*)` | ✅ « le taux réel monte malgré i = 0 » : un taux réel trop haut pèse toujours, seule la relance est bloquée |
| Victoire tendue (§6.3) | marge 3-15 % | **cours gagne ET variante dégradée perd** (Japon : historique pur = défaite à la date limite avec `|π| < 1 %`) | marge non mesurable de façon homogène entre 8 objectifs différents |
| Victoire et blocage des prix | — | toute victoire exige des **prix libres** (aucun blocage actif, rattrapage < 0,5 %) | sinon spammer le blocage « gagnait » (π gelée) |
| Fenêtres de victoire | « à déc. » | victoire dès que la condition tient : É.-U. 3 mois ; F 1983 3 mois ; Japon 12 mois **à partir de 1998** ; zone € 12 mois **à partir de 2022** ; R.-U. **à la date limite** (24 derniers mois) | éviter des victoires précoces hors période historique |
| E11 blocage | `σ, σ_d` | `S += 60·min(1, π_latent⁺)`, décroissance 12 %/mois, rattrapage 20 %/mois, frein d'activité 4 %·S/100 | |
| Cartes | durées ⚙️ | C3 12, C4 6, C5 9, C6 3, C7 instantanée, C8 permanente, C9 12, C10 6, C11 6, C12 12 mois ; recharge 6 mois ; main ≤ 3 | C1 6 et C2 3 = ✅ |
| Quiz | alerte critique + 6 mois | idem ; au plus un quiz « critique » tous les 3 mois | |

### 8.2 Écarts par niveau
- **Rome** : réforme disponible en janv. 306 (t = 60, ✅ date) ; π latente = 0,25·(1 − teneur) + 0,25·(1 − confiance/100) + 0,1·solde ; dévaluation 0,004·solde/mois ; montée de teneur 0,2/mois vers 0,95, freinée si solde > 0,6 ; confiance : vitesse 0,15, perte 0,5 par point d'inflation au-delà de 5 % ; grogne de l'armée sous 0,3. Victoire : réforme faite + confiance ≥ 70 + S ≤ 20 + prix libres. Le levier Structurel verrouillé lève `LOCKED_LEVER`.
- **Allemagne** : déficit `def = (réparations + 0,55)·(1 + 2·π_m) − 1 − 0,3·austérité` (réparations 0,8 ✅ → 0,3 après Dawes ; **effet d'érosion fiscale** ajouté, idée non nommée dans le cours) ; création monétaire `0,2·χ·def + 0,2·(πᵉ_m − i_m)·mon` (crédit privé) ; vitesse : `lnV → ν·πᵉ_m` avec `ν = 2` à la vitesse 0,15/mois (au lieu de `V = V₀·exp(ν·πᵉ)` instantané) ; `λ` mensuel 0,35 ; démonétisation `exp(−1,2·(π_m − 0,5)⁺)`. Le Rentenmark est aussi un levier ponctuel (en plus de C7) : refusé si `def > 12 %` (non consommé, C − 0,05, pop − 2). Le Reichsmark-or lève `PRECONDITION_FAILED` sans Rentenmark + Dawes + 3 mois de prix stables. Dawes disponible en janv. 1924 (✅ 1924). Pas de choc de spéculation scripté ; `Confiance · possédants` réduit `ν` de 30 %. La stratégie du cours contient le déficit (austérité 0,5, monétisation 0,7) **avant** Dawes, puis Dawes → arrêt de l'émission → Rentenmark → Reichsmark.
- **France 1945** : `T` et `S` proportionnels au revenu `Q` ; épargne spontanée 700 → 200 (25 %/mois, « désir de consommer » ✅ idée), fuite devant la monnaie `−0,25·π` ; appel à l'épargne ≤ 400, efficacité `exp(−π/0,4)` ; ajustement par les prix progressif `π_m = 0,15·(écart/O − érosion)` (×0,2 à la baisse) ; **canal salaire-consommation** : l'érosion du pouvoir d'achat est rattrapée à 25 %/mois (gel des salaires : ×0,3) au lieu d'une part fixe `κ_w = 0,5` ; épargne forcée = absorbe 50 % de l'écart (✅ ajustement par les quantités) mais ne compte pas dans l'écart de victoire ; reconstruction ≤ 500, capacité `+1,2·I/12` par mois après **18 mois** ; relance ≤ 400 ; impôts 1 400 → 1 900. Badges : `Keynes · fiscalité` (fiche : `Impôts · T`), `Marczewski · salaires` (fiche : `Salaires · gel`). Défaite « flambée » sur l'inflation mensuelle annualisée.
- **Royaume-Uni** : `ẇ = a/u − c` avec `a = 0,0025026`, `c = 0,0455` (✅ 2,6 % à 3,5 % ; ẇ = 0 au NAWRU 5,5 % 📈) ; prix lissés (0,1/mois) ; `ι` dérive (+0,004/mois sous 3,5 % de chômage) ; `u` de base 4,5 % avec hystérèse 0,004 ; dérive de demande fordiste jusqu'à +3 % ; `π*` = 3,1 % ✅ (OCDE Ensemble 1960-68) ; crise de la livre si `B < −2`. `Plafond · salaires` **fusionné** dans `Négociation · salaires` ; `Rigueur · budget` = valeurs négatives du levier budgétaire.
- **États-Unis** : `α = 1,0` (fiche : 0,5) et `κ = 0,6` (≈ 7,8/12,5 ✅) pour retrouver un ratio de sacrifice proche de Volcker ; `L = 9` ; tracteurs : `i ≥ 15 %` pendant 3 mois ⇒ pop − 3 (recharge 12 mois) ; Mexique : août 1982 (✅ 1982) si `i` moyen ≥ 13 % ⇒ demande − 1 pt pendant 6 mois, pop − 3. Victoire : `π ≤ 4 %` 3 mois + pop ≥ 15.
- **France 1983** : `π*` SME 3,5 % ; salaires désindexés suivant une **norme** `C·cible + (1 − C)·πᵉ` ; effet concurrence **transitoire** (montée 24 mois) ; solde `B` : sensibilité à `q` 0,4, à la relance 2,0, à l'écart 0,6, ajustement 1/24, compétitivité hors-prix jusqu'à +4,5 pts (vitesse 0,02) ; faillites si dette privée ≥ 1,6. La dévaluation est un levier ponctuel qui provoque la défaite `sortie_du_sme` (fiche : « verrouillé » et « tentative = défaite » ; la seconde est retenue). Le bouton `Geerolf · taux réel` est un affichage sans effet.
- **Japon** : choc bancaire (report 0,8 de la chute d'actifs ✅ −60 %, credit crunch 8 pts de demande au maximum) ; `c = 0,3` ; πᵉ « collée » : `λ` × 0,3 à la hausse si les salaires ne suivent pas ; plancher nominal −1,5 % (souplesse 0,3) ; poussée salariale `1,2 %·w·(1 − πᵉ/cible)⁺` (plafonnée quand πᵉ atteint la cible) ; QE en `√QE` ; base monétaire ×3 en 60 mois à QE = 1 (✅ ×3 2010-2015). L'historique pur finit à **+0,3 %** en 2016 (✅ −0,1 %) et à **211 %** de dette (✅ 250 % en 2015) : écarts assumés du modèle.
- **Zone euro** : Covid en mars 2020 (✅ mois des TLTRO) : choc de demande −12 pts, décroissance 0,92/mois ; trajectoire du choc d'offre interpolée (repli mi-2020, pic mi-2022 = dates ✅, amplitudes ⚙️) ; effets de second tour `(0,15 + 0,4·indexation)·s` décalés de 6 mois ; **πᵉ s'adapte sur la sous-jacente** (✅ Lagarde) ; spread `1 % + 2 %·(d_S − 1)⁺ + 0,36·(i − 1 %)⁺·d_S − QE − LTRO − PEPP`. `Lagarde · patience` n'est pas un levier (= ne rien changer) ; PEPP = carte C5.

### 8.3 Points à vérifier (moteur)
- **Mode Lucas et retard des taux** : l'effet d'un changement de taux arrive après `L` mois, déjà connu ⇒ il ne crée **jamais** de surprise ; seules les mesures budgétaires immédiates et les chocs (`lucasShocks`) en créent. À discuter (lecture stricte de Lucas 1972 : une décision monétaire **inattendue** devrait surprendre).
- **Allemagne** : le cours ne quantifie ni la vitesse de circulation ni l'érosion des recettes ; la date de l'explosion dans le jeu (inaction : démonétisation en fév. 1923) n'est **pas** un repère du cours.
