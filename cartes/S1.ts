// Réglages des cartes des jeux CARTE de la séance 1 (validés en décembre 2026).
//  - vue : la zone affichée au départ (longitude ouest, latitude sud, longitude est, latitude nord) ;
//  - encart : une seconde petite carte dans un coin (ex. Amérique du Nord) ;
//  - villes (niveau « ville ») : les points cliquables, réponses et leurres.
//    `alias` : les autres façons dont le .docx nomme ce lieu.

import type { ReglageCarte } from "../src/jeux/carte/reglage";

const reglages: Record<string, ReglageCarte> = {
  "S1-10": {
    vue: [-28, 34, 31, 71], // élargie à l'ouest : l'encart tient dans l'Atlantique
    encart: { titre: "Amérique du Nord", vue: [-125, 24, -66, 50] },
  },
  "S1-49": {
    vue: [-9.5, 39.5, 17, 55],
    villes: [
      // Réponses
      { nom: "Paris (Orly)", lat: 48.73, lon: 2.37, alias: ["Orly"] },
      { nom: "Nantes", lat: 47.22, lon: -1.55 },
      { nom: "Lyon", lat: 45.76, lon: 4.84 },
      { nom: "Montpellier", lat: 43.61, lon: 3.88 },
      { nom: "Londres (Heathrow)", lat: 51.47, lon: -0.45, alias: ["Londres Heathrow", "Londres"] },
      { nom: "Francfort", lat: 50.11, lon: 8.68 },
      { nom: "Munich", lat: 48.14, lon: 11.58 },
      { nom: "Barcelone", lat: 41.39, lon: 2.17 },
      // Leurres
      { nom: "Marseille", lat: 43.30, lon: 5.37 },
      { nom: "Bordeaux", lat: 44.84, lon: -0.58 },
      { nom: "Toulouse", lat: 43.60, lon: 1.44 },
      { nom: "Nice", lat: 43.71, lon: 7.26 },
      { nom: "Lille", lat: 50.63, lon: 3.06 },
      { nom: "Strasbourg", lat: 48.57, lon: 7.75 },
      { nom: "Genève", lat: 46.20, lon: 6.14 },
      { nom: "Amsterdam", lat: 52.37, lon: 4.90 },
      { nom: "Bruxelles", lat: 50.85, lon: 4.35 },
      { nom: "Düsseldorf", lat: 51.23, lon: 6.77 },
      { nom: "Hambourg", lat: 53.55, lon: 9.99 },
      { nom: "Berlin", lat: 52.52, lon: 13.40 },
      { nom: "Zurich", lat: 47.38, lon: 8.54 },
      { nom: "Vienne", lat: 48.21, lon: 16.37 },
      { nom: "Madrid", lat: 40.42, lon: -3.70 },
      { nom: "Milan", lat: 45.46, lon: 9.19 },
      { nom: "Rome", lat: 41.90, lon: 12.50 },
      { nom: "Dublin", lat: 53.35, lon: -6.26 },
      { nom: "Manchester", lat: 53.48, lon: -2.24 },
    ],
  },
};

export default reglages;
