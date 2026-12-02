# Prénoms en France

Petit site statique pour explorer les prénoms donnés en France, de 1900 à aujourd'hui :

- **Évolution d'un prénom** (`/evolution/?p=LÉO&s=m`) : naissances par année, Féminin, Masculin ou les deux.
- **Top 10 par année** (`/top/?a=1985`) : les prénoms les plus donnés une année, chez les filles et chez les garçons.

Site : https://alexislpz.github.io/prenoms/

Données : [INSEE, fichier des prénoms](https://www.insee.fr/fr/statistiques/8595130) (`prenoms-2025-nat.csv`).

## Développement

```bash
npm install
npm run dev        # http://localhost:5173/prenoms/
npm test           # tests unitaires (Vitest)
npm run build      # build de production dans dist/
```

## Mettre à jour les données (une fois par an)

1. Télécharger le nouveau fichier national sur la page INSEE et le placer à la racine (ex. `prenoms-2026-nat.csv`).
2. Régénérer les JSON :
   ```bash
   npm run prepare-data -- prenoms-2026-nat.csv
   ```
3. Vérifier en local (`npm run dev`), puis commiter le CSV et `public/data/`. Le push sur `main` redéploie le site.

## Organisation

- `index.html`, `evolution/index.html`, `top/index.html` : les trois pages (accueil, évolution, top 10).
- `scripts/prepare-data.ts` : transforme le CSV en JSON (`index.json` pour la recherche, un fichier par première lettre pour les séries, `top.json` pour le top 10 par année).
- `src/normalize.ts` : recherche insensible aux accents et à la casse.
- `src/data.ts` : chargement des JSON, avec cache.
- `src/chart.ts` : graphique Chart.js.
- `src/evolution.ts` : page Évolution (saisie, suggestions, sélecteur de sexe, URL partageable).
- `src/top.ts` : page Top 10 (choix de l'année, listes cliquables).
- `src/ranking.ts` : calcul du top N avec gestion des égalités.

Le CSV n'est jamais chargé par le navigateur : seuls les petits JSON de `public/data/` sont servis.
