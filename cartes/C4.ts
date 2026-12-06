// Réglages des cartes des jeux CARTE du cours 4 de géopolitique (non encore validés).
// Voir cartes/S1.ts et src/jeux/carte/reglage.ts pour le sens de chaque réglage.

import type { ReglageCarte } from "../src/jeux/carte/reglage";

const SAHEL = { pays: ["Mali", "Burkina Faso", "Niger", "Chad", "Mauritania"], nom: "Sahel" };

const reglages: Record<string, ReglageCarte> = {
  // 4 étapes dans l'ordre du .docx ; chaque pays listé est un lieu à trouver.
  // « Sahel » : un des pays sahéliens suffit. Le Cachemire est un point.
  // Les pays entre parenthèses « (+ Ukraine, Sahel) » sont aussi demandés.
  "GEO-C4-15": {
    vue: [-25, -48, 180, 68],
    ordre: true,
    cibles: {
      "Arc de crises africain": [{ pays: ["Sudan"] }, SAHEL, { pays: ["Dem. Rep. Congo"] }, { pays: ["Nigeria"] },
        { pays: ["Somalia", "Somaliland"], nom: "Somalie" }],
      "Points chauds d'escalade": [{ ville: "Cachemire" }, { pays: ["S. Sudan"] },
        { pays: ["Ethiopia", "Eritrea"], nom: "Éthiopie / Érythrée" }, { pays: ["Dem. Rep. Congo"] }, { pays: ["Syria"] },
        { pays: ["Ukraine"] }, SAHEL],
      "Les plus pacifiques": [{ pays: ["Iceland"] }, { pays: ["Ireland"] }, { pays: ["New Zealand"] }, { pays: ["Austria"] }, { pays: ["Switzerland"] }],
      "Les moins pacifiques": [{ pays: ["Sudan"] }, { pays: ["Ukraine"] }, { pays: ["Russia"] }],
    },
    villes: [
      { nom: "Cachemire", lat: 34.3, lon: 75.5 },
      // Leurres
      { nom: "Tibet", lat: 31, lon: 88 },
      { nom: "Haut-Karabagh", lat: 39.8, lon: 46.75 },
      { nom: "Sahara occidental", lat: 24.5, lon: -13 },
    ],
  },
};

export default reglages;
