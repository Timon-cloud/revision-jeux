// Recettes des jeux CALCUL du CM4 de marketing (choix d'interprétation non encore validés).
// Voir recettes/S1.ts pour la forme d'une recette.

import { ecrireNombre as n } from "../src/commun/nombres";
import { NB_TIRAGES, entier, type Recette, type Tirage } from "../src/jeux/calcul/recette";

const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);

const recettes: Record<string, Recette> = {
  // NPS : 100 à 1 000 réponses, réparties au hasard entre les trois groupes de notes.
  //   Les effectifs sont donnés par tranche de notes (9–10, 7–8, 0–6), sans le nom
  //   du groupe : il faut savoir qui est promoteur ou détracteur. Tolérance 1 point.
  // CAC : dépense 5 000 à 500 000 € (pas de 1 000), 100 à 20 000 nouveaux clients
  //   (pas de 50). Tolérance 1 %.
  "MK-CM4-12": () => ({
    tirages: repeter(() => {
      const total = entier(100, 1000, 10);
      const promoteurs = entier(0, total);
      const detracteurs = entier(0, total - promoteurs);
      const passifs = total - promoteurs - detracteurs;
      const nps = ((promoteurs - detracteurs) / total) * 100;
      const depense = entier(5000, 500000, 1000);
      const clients = entier(100, 20000, 50);
      return {
        donnees: [
          `Customer survey: **${n(total)} answers**.`,
          `Rated 9 or 10: **${n(promoteurs)}** · rated 7 or 8: **${n(passifs)}** · rated 0 to 6: **${n(detracteurs)}**`,
          `Acquisition spend: **€${n(depense)}** for **${n(clients)} new customers**.`,
        ],
        questions: [
          { type: "nombre", id: "nps", libelle: "NPS?", attendu: nps, negatif: true, decimales: 1,
            tolerance: { valeur: 1, relative: false } },
          { type: "nombre", id: "cac", libelle: "CAC?", attendu: depense / clients, unite: "€",
            tolerance: { valeur: 1, relative: true } },
        ],
      };
    }),
  }),
};

export default recettes;
