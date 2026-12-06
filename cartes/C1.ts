// Réglages des cartes des jeux CARTE du cours 1 de géopolitique (non encore validés).
// Voir cartes/S1.ts et src/jeux/carte/reglage.ts pour le sens de chaque réglage.
// Les noms de pays sont ceux, en anglais, de la carte Natural Earth.

import type { ReglageCarte } from "../src/jeux/carte/reglage";

const EUROPE_OUEST_1949 = ["United Kingdom", "France", "Belgium", "Netherlands", "Luxembourg", "Norway", "Denmark", "Iceland", "Italy", "Portugal"];

const reglages: Record<string, ReglageCarte> = {
  // Le Rimland : 3 étapes, dans l'ordre du .docx (pactes, brèches, thalassocratie chinoise).
  // Chaque pays listé est un lieu à trouver ; les membres ajoutés entre parenthèses (+ …) ne sont pas demandés.
  "GEO-C1-03": {
    vue: [-15, -45, 180, 66],
    encart: { titre: "Amérique du Nord", vue: [-125, 24, -60, 55] },
    ordre: true,
    cibles: {
      "OTAN": [
        { pays: ["United States of America", "Canada"], nom: "Amérique du Nord" },
        { pays: EUROPE_OUEST_1949, nom: "Europe de l'Ouest" },
      ],
      "Pacte de Bagdad": [{ pays: ["Turkey"] }, { pays: ["Iraq"] }, { pays: ["Iran"] }, { pays: ["Pakistan"] }],
      "OTASE": [{ pays: ["Philippines"] }, { pays: ["Thailand"] }, { pays: ["Pakistan"] }],
      "ANZUS": [{ pays: ["Australia"] }, { pays: ["New Zealand"] }, { pays: ["United States of America"] }],
      "Traités bilatéraux": [{ pays: ["Japan"] }, { pays: ["South Korea"] }, { pays: ["Taiwan"] }],
      "Brèche : pays non aligné": [{ pays: ["India"] }],
      "Brèche : bascule de 1979": [{ pays: ["Iran"] }],
      "Ligne en neuf traits": [{ ville: "Mer de Chine méridionale" }],
      "Récif poldérisé de Fiery Cross": [{ ville: "Îles Spratleys" }],
      "Première chaîne d'îles": [{ pays: ["Japan"] }, { pays: ["Taiwan"] }, { pays: ["Philippines"] }],
    },
    villes: [
      { nom: "Mer de Chine méridionale", lat: 14.5, lon: 114.5 },
      { nom: "Îles Spratleys", lat: 9.6, lon: 112.9 },
      // Leurres
      { nom: "Îles Paracels", lat: 16.5, lon: 111.8 },
      { nom: "Mer de Chine orientale", lat: 29, lon: 125 },
      { nom: "Mer de Java", lat: -5, lon: 110 },
      { nom: "Golfe du Bengale", lat: 15, lon: 88 },
    ],
  },

  // Les 12 choke points : les points portent le nom de l'élément ; la localisation du .docx
  // s'affiche une fois le point trouvé. Leurres : d'autres passages maritimes.
  "GEO-C1-07": {
    vue: [-95, -56, 150, 68],
    lieuEstElement: true,
    villes: [
      { nom: "Malacca", lat: 2.5, lon: 101.3 },
      { nom: "Détroit de Taïwan", lat: 24.3, lon: 119.5 },
      { nom: "Pas de Calais", lat: 51, lon: 1.5 },
      { nom: "Gibraltar", lat: 35.95, lon: -5.6 },
      { nom: "Bosphore", lat: 41.15, lon: 29.08 },
      { nom: "Dardanelles", lat: 40.2, lon: 26.4 },
      { nom: "Bab-el-Mandeb", lat: 12.6, lon: 43.4 },
      { nom: "Canal de Suez", lat: 30.5, lon: 32.35 },
      { nom: "Détroit de Macassar", lat: -2, lon: 118 },
      { nom: "Ormuz", lat: 26.6, lon: 56.4 },
      { nom: "Cap de Bonne-Espérance", lat: -34.36, lon: 18.47 },
      { nom: "Canal de Panama", lat: 9.1, lon: -79.7 },
      // Leurres
      { nom: "Détroit de la Sonde", lat: -6, lon: 105.8 },
      { nom: "Détroit de Lombok", lat: -8.7, lon: 115.7 },
      { nom: "Détroit de Corée", lat: 34.2, lon: 129.2 },
      { nom: "Canal du Mozambique", lat: -17, lon: 41.5 },
      { nom: "Skagerrak", lat: 57.8, lon: 9 },
      { nom: "Détroit de Bass", lat: -39.5, lon: 146.5 },
      { nom: "Cap Horn", lat: -55.98, lon: -67.27 },
      { nom: "Détroit de Magellan", lat: -53.5, lon: -70.5 },
      { nom: "Détroit d'Otrante", lat: 40.2, lon: 18.9 },
      { nom: "Canal de Kiel", lat: 54.2, lon: 9.6 },
    ],
  },
};

export default reglages;
