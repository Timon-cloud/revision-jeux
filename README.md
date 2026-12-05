# Révision — jeux type JetPunk

Site de révision généré à partir de cours annotés (.docx).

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
