# Prénoms en France

Petit site statique pour visualiser le nombre de naissances par prénom en France, de 1900 à aujourd'hui.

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

- `scripts/prepare-data.ts` : transforme le CSV en JSON (`public/data/index.json` pour la recherche, un fichier par première lettre pour les séries).
- `src/normalize.ts` : recherche insensible aux accents et à la casse.
- `src/data.ts` : chargement des JSON, avec cache.
- `src/chart.ts` : graphique Chart.js.
- `src/main.ts` : interface (saisie, suggestions, sélecteur de sexe, URL partageable `?p=LÉO&s=m`).

Le CSV n'est jamais chargé par le navigateur : seuls les petits JSON de `public/data/` sont servis.
