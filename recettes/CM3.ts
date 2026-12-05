// Recettes des jeux CALCUL du CM3 de marketing (choix d'interprétation non encore validés).
// Voir recettes/S1.ts pour la forme d'une recette.

import { NB_TIRAGES, entier, type Recette, type Tirage } from "../src/jeux/calcul/recette";

const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);
const exact = { valeur: 0, relative: false };

const recettes: Record<string, Recette> = {
  // Gamme d'un produit : 2 à 6 lignes, 1 à 6 produits par ligne.
  // L'« organigramme » est affiché ligne par ligne (Line 1: 1a · 1b · 1c) ;
  // on demande la largeur, la profondeur d'une ligne tirée au hasard, puis la longueur.
  "MK-CM3-06": () => ({
    tirages: repeter(() => {
      const tailles = Array.from({ length: entier(2, 6) }, () => entier(1, 6));
      const ligne = entier(1, tailles.length);
      return {
        donnees: [
          "A company's product mix:",
          ...tailles.map((n, i) =>
            `**Line ${i + 1}:** ${Array.from({ length: n }, (_, j) => `${i + 1}${"abcdef"[j]}`).join(" · ")}`),
        ],
        questions: [
          { type: "nombre", id: "largeur", libelle: "Width of the product mix?", attendu: tailles.length, tolerance: exact, decimales: 0 },
          { type: "nombre", id: "profondeur", libelle: `Depth of Line ${ligne}?`, attendu: tailles[ligne - 1], tolerance: exact, decimales: 0 },
          { type: "nombre", id: "longueur", libelle: "Length of the product mix?", attendu: tailles.reduce((a, b) => a + b, 0), tolerance: exact, decimales: 0 },
        ],
      };
    }),
  }),
};

export default recettes;
