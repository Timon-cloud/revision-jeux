// Recettes des jeux CALCUL du cours 2 de géopolitique (choix d'interprétation non encore validés).
// Voir recettes/S1.ts pour la forme d'une recette.

import { melanger } from "../src/commun/dom";
import { ecrireNombre as n } from "../src/commun/nombres";
import { NB_TIRAGES, entier, type Recette, type Tirage } from "../src/jeux/calcul/recette";

const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);
const SIGLES = ["TPR", "UPR", "ISPR", "ECR", "MER", "MPR"];

const recettes: Record<string, Recette> = {
  // Étape 1 (une fois) : relier chaque sigle à sa composante, sous forme de choix
  // (les 6 composantes du .docx, mélangées). Étape 2 : 3 tirages de 6 parts mondiales
  // entre 1 et 55 % ; CINC = moyenne des 6 parts, tolérance du .docx (0,1 point).
  "GEO-C2-11": ({ jeu }) => {
    const paires = jeu.paires ?? [];
    const relier: Tirage = {
      donnees: ["**Étape 1** : à quelle composante correspond chaque sigle ?"],
      questions: paires.map((p, k) => ({
        type: "choix" as const, id: `sigle-${k}`, libelle: p.gauche, bonne: p.droite,
        choix: melanger(paires.map((x) => x.droite)),
      })),
    };
    const calculs = repeter(() => {
      const parts = SIGLES.map(() => entier(1, 55));
      return {
        donnees: ["**Étape 2** : parts mondiales du pays —", SIGLES.map((s, k) => `${s} **${parts[k]} %**`).join(" · ")],
        questions: [{ type: "nombre", id: "cinc", libelle: "CINC ?", attendu: parts.reduce((a, b) => a + b, 0) / 6, unite: "%", decimales: 1 }],
      };
    });
    return { tirages: paires.length ? [relier, ...calculs] : calculs };
  },

  // Étape 1 : deux pays fictifs (PIB 100 à 30 000 Md$, population 5 à 1 500 M).
  //   Indice = PIB × PIB/hab ; pour garder des nombres lisibles, on l'exprime en
  //   « Md$ × milliers de $ » (PIB en Md$, PIB/hab en milliers de $). Puis : qui est le plus puissant ?
  // Étape 2 : un écart de log entre 0,5 et 7 → rapport e^x. Tolérance 2 % (.docx).
  // La question bonus du .docx s'affiche à la fin du dernier tirage.
  "GEO-C2-14": ({ jeu }) => {
    const tirages = repeter(() => {
      const pays = ["A", "B"].map((nom) => {
        const pib = entier(100, 30000, 10);
        const pop = entier(5, 1500);
        return { nom, pib, pop, indice: pib * ((pib * 1e9) / (pop * 1e6) / 1000) };
      });
      const ecart = entier(50, 700) / 100;
      return {
        donnees: [
          ...pays.map((p) => `Pays **${p.nom}** : PIB **${n(p.pib)} Md$**, population **${n(p.pop)} millions**.`),
          `Étape 2 : écart de log (népérien) entre deux puissances : **${n(ecart)}**.`,
        ],
        questions: [
          ...pays.map((p) => ({ type: "nombre" as const, id: `indice-${p.nom}`, libelle: `Indice de ${p.nom} (Md$ × milliers de $) ?`, attendu: p.indice, decimales: 0 })),
          { type: "choix", id: "plus-puissant", libelle: "Le plus puissant ?", choix: ["A", "B"],
            bonne: pays[0].indice >= pays[1].indice ? "A" : "B" },
          { type: "nombre", id: "rapport", libelle: "Rapport de puissance (eˣ) ?", attendu: Math.exp(ecart), decimales: 1 },
        ],
      };
    });
    if (jeu.question_suite) tirages[tirages.length - 1].conclusion = `Pour aller plus loin : ${jeu.question_suite}`;
    return { tirages };
  },
};

export default recettes;
