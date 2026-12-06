# Révision — jeux type JetPunk

Site de révision généré à partir de cours annotés (.docx).

## Lancer le site en local

```bash
npm install
npm run dev
```

puis ouvrir http://localhost:5173.

- `npm test` : tests de la correction tolérante.
- `npm run e2e` (site lancé avec `npm run dev`) : joue les vrais jeux de la séance 1 dans un navigateur ; s'arrête au premier échec.
- `npm run build` : produit le site statique dans `dist/`, prêt à héberger.

## Ajouter une séance

1. Déposer le fichier dans `cours/<Matière>/`, par ex. `cours/Économie/Economie_Seance2_annote.docx`
   (le numéro de séance est lu dans le nom du fichier : `Seance2` → `S2`).
2. Lancer l'extraction :

   ```bash
   pip install -r requirements.txt
   python3 scripts/extract.py
   ```

3. Lire le rapport : les **ERREUR** (bloc inutilisable) et les **attention** (à vérifier,
   schéma SVG à dessiner, recette de calcul à écrire).

Sorties : `public/data/index.json` et `public/data/<matiere>/<séance>/seance.json` + `images/`.

## Ce qui n'est pas automatique

- `schemas/<id>.svg` : chaque jeu SCHEMA est redessiné à la main en SVG.
- `recettes/<séance>.ts` : chaque jeu CALCUL a une petite recette qui traduit son « générateur ».
  Le nom du fichier est libre (tous les fichiers sont réunis) : quand deux matières ont des séances
  de même nom (CM1…), on préfixe, ex. `recettes/FIN-CM1.ts` pour la comptabilité.
- `graphiques/<séance>.ts` : les mauvaises réponses des QCM des jeux GRAPHIQUE.
- `cartes/<séance>.ts` : la zone affichée (et les villes) de chaque jeu CARTE ; pour les niveaux
  « zone » ou « point », ce qu'il faut toucher pour chaque élément (`cibles`).
- `graphiques/<id>.svg` : un graphique « à tracer » (absent du cours), dessiné par
  `scripts/dessiner_schemas.py` à partir du tableau du cours.

## Plusieurs séances dans un .docx, cours en anglais

- Un .docx peut regrouper plusieurs séances : chacune commence par un **Titre** et un
  **Sous-titre** qui donne son numéro (« CM1 … »).
- Si la légende du .docx contient « Langue des jeux : anglais », l'interface de ses séances
  (boutons, consignes, messages) s'affiche en anglais (`src/commun/langue.ts`).

## Mise en ligne (Vercel)

Le site est publié par Vercel, gratuitement, depuis ce dépôt GitHub (qui reste privé).
`vercel.json` dit à Vercel comment le construire : `npm ci`, puis `npm run build`, et publier le dossier `dist`.

- **Chaque envoi sur la branche `main`** (`git push`) reconstruit et republie le site en une minute environ.
- **Ajouter une séance en ligne** : lancer `npm run extract` sur son ordinateur, puis envoyer
  (`git add`, `git commit`, `git push`). Vercel ne lance pas l'extraction : il publie les fichiers
  de `public/data/` tels qu'ils sont dans le dépôt.
- **Le dépôt est privé, mais le site ne l'est pas** : toute personne qui connaît l'adresse peut l'ouvrir.
  Il demande aux moteurs de recherche de ne pas le référencer (`public/robots.txt` et la balise
  `noindex` de `index.html`).
