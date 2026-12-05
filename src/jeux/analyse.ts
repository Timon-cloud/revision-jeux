// ANALYSE : quatre cases (problème → cause → solution → résultat) et des étiquettes
// à y glisser. C'est un TRIER particulier : chaque case reçoit une étiquette.
// On réutilise donc le moteur TRIER (toucher ou glisser, correction, erreurs),
// avec une mise en page en enchaînement fléché.

import type { JeuAnalyse, JeuTrier } from "../types";
import type { Moteur } from "./moteur";
import { trier } from "./trier";

export const analyse: Moteur<JeuAnalyse> = {
  consigneParDefaut: "Remets chaque étiquette dans sa case.",

  monter(zone, jeu, ctx, cles) {
    const commeTrier: JeuTrier = {
      ...jeu,
      type: "TRIER",
      categories: jeu.etapes.map((e) => e.case),
      cartes: jeu.etapes.map((e) => ({ texte: e.etiquette, categorie: e.case })),
      nomCase: "case",
      enchainement: true,
    };
    return trier.monter(zone, commeTrier, ctx, cles);
  },
};
