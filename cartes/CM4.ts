// Réglages des cartes des jeux CARTE du CM4 de marketing (non encore validés).
// Voir cartes/S1.ts pour le sens de chaque réglage.

import type { ReglageCarte } from "../src/jeux/carte/reglage";

const reglages: Record<string, ReglageCarte> = {
  "MK-CM4-02": {
    // De la côte ouest des États-Unis à la Chine : les 8 marchés tiennent dans la vue.
    vue: [-125, 18, 135, 62],
    // Le pays à toucher est le marché lui-même ; ses chiffres s'affichent une fois trouvé.
    lieuEstElement: true,
  },
};

export default reglages;
