# Prénoms en France (1900 → 2025) : plan

Un petit site personnel. On tape un prénom et on voit sur un graphique le nombre de naissances par an depuis 1900, pour les garçons, pour les filles ou pour les deux. Il doit marcher sur ordinateur et sur téléphone.

## 1. Décisions prises

| Sujet | Décision |
|---|---|
| Architecture | Site **100 % statique**, sans serveur ni base de données |
| Données | Fichier INSEE `prenoms-2025-nat.csv`, transformé à l'avance par un script de préparation |
| Front | **Vite + TypeScript**, sans framework |
| Graphique | **Chart.js** : bon support tactile, responsive, info-bulles incluses |
| Sexe | Sélecteur **Masculin / Féminin / Les deux** (les deux = la somme) |
| Recherche | Ne tient compte **ni des accents ni de la casse** (« helene » trouve « HÉLÈNE ») |
| Hébergement | **GitHub Pages**, déployé par GitHub Actions, repo `AlexisLPZ/prenoms` |

## 2. Ce que contient le fichier source

Vérifié sur `prenoms-2025-nat.csv` :

- Il est en UTF-8, avec des fins de ligne CRLF et des colonnes séparées par `;`.
- Ses colonnes sont `sexe;prenom;periode;valeur;rang`. `sexe` vaut `1` pour les garçons et `2` pour les filles.
- Il compte 724 645 lignes, **49 163 prénoms distincts** et 126 années (1900 → 2025).
- **Il n'a ni ligne `_PRENOMS_RARES` ni année `XXXX`** : ce millésime les exclut déjà. Le script gardera quand même un filtre défensif pour les anciens formats.
- **Le prénom `RARES` est gardé.** Il apparaît sur 15 lignes, chez les garçons uniquement, de 2009 à 2025, avec 5 à 15 naissances par an. Ce n'est pas la catégorie agrégée de l'INSEE, qui comptait des dizaines de milliers de naissances par an, mais le prénom roumain *Rareș* écrit sans accent. On le traite comme les autres prénoms.
- **Toutes les valeurs sont arrondies au multiple de 5**, avec un minimum de 5. Quand une année manque pour un prénom, le nombre de naissances est inférieur au seuil de diffusion : on l'affichera comme **0**, et une note sous le graphique l'expliquera.
- **Les orthographes avec et sans accent sont des prénoms distincts** dans le fichier. Par exemple `LÉO` compte 3 420 naissances en 2025 et `LEO` 170, ou encore `LÉA` et `LEA`.
- Certains prénoms contiennent des apostrophes, des tirets ou des trémas (`ARC'HANTAEL`, `ANAŸS`). La normalisation doit les gérer.

## 3. Structure du projet

```
prenoms/
├── PLAN.md
├── README.md
├── prenoms-2025-nat.csv     # source INSEE, commitée (jamais chargée par le navigateur)
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
├── scripts/
│   └── prepare-data.ts      # CSV → JSON (lancé à la main, une fois par an)
├── public/
│   └── data/                # JSON générés, commités
│       ├── index.json       # liste des prénoms pour l'autocomplétion
│       └── a.json … z.json  # séries par première lettre normalisée
├── src/
│   ├── main.ts              # branchement de l'UI
│   ├── normalize.ts         # suppression des accents et de la casse
│   ├── data.ts              # chargement et cache des fichiers JSON
│   ├── chart.ts             # configuration Chart.js
│   └── style.css
└── .github/workflows/
    └── deploy.yml           # build puis déploiement sur GitHub Pages
```

Le CSV source (16 Mo) **est commité**, ce qui rend le projet reproductible. Il reste sous la limite de 50 Mo au-delà de laquelle GitHub affiche un avertissement. Il n'est **jamais servi au navigateur** : il est hors de `public/`, et le build ne l'inclut pas. Les JSON générés sont commités aussi. Le déploiement n'a donc pas besoin de relancer le script.

## 4. Script de préparation (`scripts/prepare-data.ts`)

Il est écrit en TypeScript et lancé avec `npx tsx`, pour garder un seul langage dans le projet.

1. Lire le CSV ligne par ligne en streaming et retirer les `\r`.
2. Ignorer les lignes dont le prénom commence par `_` ou dont l'année n'est pas sur 4 chiffres (filtre défensif).
3. Regrouper les données par prénom (orthographe exacte du fichier), puis par sexe, puis par année.
4. Produire pour chaque prénom un tableau dense de 126 valeurs, de 1900 à 2025, avec 0 pour les années absentes.
5. Calculer la **clé normalisée** du prénom : minuscules, accents retirés avec NFD puis suppression des diacritiques, et `Ÿ` → `y`.
6. Écrire :
   - `index.json` : `[[prénom affiché, clé normalisée, total], …]`, trié par total décroissant pour que l'autocomplétion propose d'abord les prénoms courants ;
   - `<lettre>.json` : `{ "LÉO": { "m": [...126], "f": [...126] }, … }`, sans la clé `m` ou `f` quand la série est entièrement à zéro.
7. Afficher en sortie le nombre de prénoms et la taille des fichiers produits, pour vérification.

Taille visée : moins de 1 Mo par fichier de lettre une fois compressé en gzip, et quelques centaines de Ko pour l'index. À mesurer. Si c'est trop lourd, on découpera par les deux premières lettres.

## 5. Interface

- **Un champ de saisie** avec autocomplétion. On compare le texte tapé aux clés normalisées et on affiche les 10 premiers résultats. Taper « léo » ou « leo » propose `LÉO` et `LEO` comme deux entrées distinctes, chacune avec son total. On en choisit une, et le graphique affiche **uniquement cette orthographe**.
- **Un sélecteur à trois boutons** : Masculin / Féminin / Les deux.
- **Le graphique** : une courbe de 1900 à 2025, avec le nombre de naissances par an en ordonnée et une info-bulle au survol ou au toucher (année et valeur).
- **Un résumé sous le graphique** : le total cumulé, l'année du pic et le nombre de naissances cette année-là.
- **Le prénom dans l'URL** (`?p=LÉO&s=m`), pour partager un lien ou le mettre en favori.
- **Le mobile d'abord** : une seule colonne, un graphique pleine largeur et des zones tactiles d'au moins 44 px.
- Un état vide (« Tape un prénom ») et un message « Prénom introuvable ».

## 6. Étapes de réalisation

1. **Initialiser le projet** : `git init`, Vite + TypeScript, `.gitignore` qui exclut `node_modules` et `dist`.
2. **Écrire le script de préparation**, générer `public/data/` et vérifier quelques valeurs à la main (MARIE en 1900 : 1 065 garçons et 48 695 filles).
3. **Écrire `normalize.ts`** et ses tests unitaires avec Vitest : accents, tréma sur Y, apostrophes, casse.
4. **Construire l'UI** : saisie et autocomplétion, sélecteur de sexe, graphique, résumé, URL.
5. **Soigner le responsive** et vérifier dans le navigateur, en vue mobile et en vue bureau.
6. **Créer le repo GitHub public** `AlexisLPZ/prenoms` et faire le premier push.
7. **Déployer** : ajouter le workflow GitHub Actions et activer Pages. Le site sera à `https://alexislpz.github.io/prenoms/`, avec `base: '/prenoms/'` dans la config Vite.
8. **Écrire le README** : comment mettre à jour les données chaque année (télécharger le nouveau CSV, lancer `npm run prepare-data`, commiter).

## 7. Évolutions possibles (hors périmètre initial)

- Comparer plusieurs prénoms sur le même graphique.
- Regrouper les variantes d'orthographe (LÉO + LEO), avec une case à cocher.
- Afficher en option la part des naissances plutôt que le nombre brut (il faudrait les totaux annuels).
- Transformer le site en PWA (manifest et icône) pour l'installer sur l'écran d'accueil du téléphone.
- Ajouter les données par département (fichier `prenoms-2025-dpt.csv`).

## 8. Décisions validées

- Le repo est **public**, et le site est hébergé sur **GitHub Pages**.
- Les **orthographes restent séparées** : on choisit une variante dans l'autocomplétion.
- Le **CSV est commité**, mais le navigateur ne charge que les petits JSON.
- **TypeScript partout**, y compris pour le script de préparation.

## 9. Version 2 : accueil et top 10 par année

| Page | URL | Contenu |
|---|---|---|
| Accueil | `/prenoms/` | Deux cartes cliquables vers les pages ci-dessous |
| Évolution d'un prénom | `/prenoms/evolution/?p=LÉO&s=m` | La page d'origine, inchangée |
| Top 10 par année | `/prenoms/top/?a=1985` | Les 10 prénoms les plus donnés, Féminin et Masculin |

- **Les données** : le script produit aussi `public/data/top.json`, le top 10 par année et par sexe (environ 11 Ko gzippé).
- **La saisie de l'année** : un champ numérique de 1900 à 2025 avec des boutons ◀ ▶. L'année par défaut est la dernière disponible.
- **L'affichage** : deux colonnes (empilées sur téléphone) avec le rang, le prénom, le nombre de naissances et une barre proportionnelle.
- **Le lien entre les pages** : un clic sur un prénom ouvre sa courbe d'évolution, avec le sexe correspondant déjà sélectionné.
- **Les égalités** : à nombre égal, les prénoms sont classés par ordre alphabétique et ont le même rang. On coupe à 10.
- **Les anciens liens** : `/prenoms/?p=…` redirige vers `/prenoms/evolution/?p=…`.
