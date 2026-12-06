// Réglages des cartes des jeux CARTE du cours 6 de géopolitique (non encore validés).
// Voir cartes/S1.ts et src/jeux/carte/reglage.ts pour le sens de chaque réglage.

import type { ReglageCarte } from "../src/jeux/carte/reglage";

const EUROPE = ["France", "Germany", "United Kingdom", "Spain", "Italy", "Portugal", "Belgium", "Netherlands", "Luxembourg",
  "Switzerland", "Austria", "Ireland", "Iceland", "Norway", "Sweden", "Finland", "Denmark", "Poland", "Czechia", "Slovakia",
  "Hungary", "Slovenia", "Croatia", "Bosnia and Herz.", "Serbia", "Montenegro", "Kosovo", "Albania", "Macedonia", "Greece",
  "Bulgaria", "Romania", "Moldova", "Ukraine", "Belarus", "Lithuania", "Latvia", "Estonia", "Cyprus", "Malta"];

const reglages: Record<string, ReglageCarte> = {
  // 3 étapes dans l'ordre du .docx. Le Nord : un lieu par morceau de la liste du .docx
  // (pour l'Europe, un pays européen suffit). La ligne Brandt ne peut pas se tracer :
  // elle n'est pas jouée. Les villes du Sud global sont des points.
  "GEO-C6-03": {
    vue: [-25, -48, 180, 72],
    encart: { titre: "Amérique du Nord", vue: [-125, 24, -60, 55] },
    ordre: true,
    cibles: {
      "Nord": [
        { pays: ["United States of America", "Canada"], nom: "Amérique du Nord" },
        { pays: EUROPE, nom: "Europe" },
        { pays: ["Russia"] }, { pays: ["Israel"] }, { pays: ["Japan"] }, { pays: ["South Korea"] },
        { pays: ["Australia"] }, { pays: ["New Zealand"] },
      ],
      "Ligne Brandt": [],
      "Exceptions du FMI": [{ pays: ["Singapore"] }, { pays: ["Russia"] }],
      "Bandung": [{ ville: "Bandung" }],
      "Belgrade": [{ ville: "Belgrade" }],
      "Iekaterinbourg, 1er sommet des BRIC": [{ ville: "Iekaterinbourg" }],
      "Kazan, sommet des BRICS élargis": [{ ville: "Kazan" }],
    },
    villes: [
      { nom: "Bandung", lat: -6.91, lon: 107.61 },
      { nom: "Belgrade", lat: 44.79, lon: 20.45 },
      { nom: "Iekaterinbourg", lat: 56.84, lon: 60.6 },
      { nom: "Kazan", lat: 55.79, lon: 49.12 },
      // Leurres
      { nom: "Djakarta", lat: -6.2, lon: 106.85 },
      { nom: "Zagreb", lat: 45.81, lon: 15.98 },
      { nom: "Moscou", lat: 55.76, lon: 37.62 },
      { nom: "Novossibirsk", lat: 55.03, lon: 82.92 },
      { nom: "Saint-Pétersbourg", lat: 59.94, lon: 30.31 },
      { nom: "Sofia", lat: 42.7, lon: 23.32 },
    ],
  },
};

export default reglages;
