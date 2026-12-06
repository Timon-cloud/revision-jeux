// Recettes des jeux CALCUL du CM2 de management financier (comptabilité).
// Choix d'interprétation non encore validés. Voir recettes/S1.ts pour la forme d'une recette.

import { ecrireNombre as n } from "../src/commun/nombres";
import { NB_TIRAGES, entier, questionEtReponse, type Recette, type Tirage } from "../src/jeux/calcul/recette";
import { suiteEnTexte } from "./FIN-CM1";

const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);

/** Plan d'amortissement : dotation de chaque année (dégressif : passage au linéaire à mi-vie). */
export function plan(cout: number, vr: number, duree: number, degressif: boolean): number[] {
  if (!degressif) return Array.from({ length: duree }, () => (cout - vr) / duree);
  const taux = 2 / duree;
  const annees: number[] = [];
  let vnc = cout;
  const ddb = Math.floor(duree / 2); // années avant la mi-vie (5 ans → 2, 6 ans → 3)
  for (let i = 0; i < ddb; i++) {
    const d = Math.min(vnc * taux, vnc - vr);
    annees.push(d);
    vnc -= d;
  }
  const lineaire = (vnc - vr) / (duree - ddb);
  for (let i = ddb; i < duree; i++) annees.push(lineaire);
  return annees;
}

const recettes: Record<string, Recette> = {
  // SI 0 à 500, achats 100 à 2 000, coût des ventes de 30 à 95 % de SI + achats (par 10) ;
  // le CA (coût des ventes × 1,2 à 1,8) est affiché comme piège.
  "FIN-CM2-02": () => ({
    tirages: repeter(() => {
      const si = entier(0, 500, 10);
      const achats = entier(100, 2000, 10);
      const cv = Math.round(((si + achats) * entier(30, 95)) / 100 / 10) * 10;
      const ca = Math.round((cv * entier(12, 18)) / 10 / 10) * 10;
      return {
        donnees: [
          `Stock initial **${n(si)}** ; achats de l'exercice **${n(achats)}**`,
          `Ventes de l'exercice : chiffre d'affaires **${n(ca)}**, pour un coût des marchandises vendues de **${n(cv)}**`,
        ],
        questions: [{ type: "nombre", id: "sf", libelle: "Stock final ?", attendu: si + achats - cv, decimales: 0 }],
      };
    }),
  }),

  // Coût 1 000 à 50 000 (par 100) ; valeur résiduelle 0 (une fois sur deux) ou 5 à 15 % du coût ;
  // durée 4 à 10 ans. Tirage 1 en linéaire, tirage 2 en dégressif, tirage 3 au hasard.
  // Le taux dégressif s'applique à la valeur nette (sans descendre sous la valeur résiduelle).
  // La question de suite est posée en choix à la fin du dernier tirage.
  "FIN-CM2-04": ({ jeu }) => {
    const suite = questionEtReponse(jeu.question_suite);
    const tirages = Array.from({ length: NB_TIRAGES }, (_, t): Tirage => {
      const degressif = t === 0 ? false : t === 1 ? true : Math.random() < 0.5;
      const cout = entier(1000, 50000, 100);
      const vr = Math.random() < 0.5 ? 0 : Math.round((cout * entier(5, 15)) / 100);
      const duree = entier(4, 10);
      const annee = entier(1, duree);
      const dotations = plan(cout, vr, duree, degressif);
      const cumul = dotations.slice(0, annee).reduce((a, b) => a + b, 0);
      return {
        donnees: [
          `Machine achetée **${n(cout)}**, valeur résiduelle **${n(vr)}**, durée d'utilité **${duree} ans**`,
          degressif
            ? `Méthode **dégressive** (taux ${n(200 / duree)} %), passage au linéaire à mi-vie`
            : "Méthode **linéaire**",
        ],
        questions: [
          { type: "nombre", id: "dotation", libelle: `Dotation de l'année ${annee} ?`, attendu: dotations[annee - 1], decimales: 0 },
          { type: "nombre", id: "cumul", libelle: `Amortissements cumulés fin d'année ${annee} ?`, attendu: cumul, decimales: 0 },
          { type: "nombre", id: "vnc", libelle: `Valeur nette fin d'année ${annee} ?`, attendu: cout - cumul, decimales: 0 },
        ],
      };
    });
    if (suite.reponse) {
      const choix = ["la linéaire", "la dégressive"];
      tirages[tirages.length - 1].questions.push({ type: "choix", id: "suite", libelle: suite.question,
        choix: choix.includes(suite.reponse) ? choix : [...choix, suite.reponse], bonne: suite.reponse });
    }
    return { tirages };
  },

  // Coût 1 000 à 50 000 (par 100) ; amortissements cumulés 10 à 95 % ; prix 0 à 60 % du coût.
  "FIN-CM2-05": () => ({
    tirages: repeter(() => {
      const cout = entier(1000, 50000, 100);
      const cumul = (cout * entier(10, 95)) / 100;
      const prix = (cout * entier(0, 60)) / 100;
      return {
        donnees: [
          `Immobilisation au coût brut de **${n(cout)}**, amortie de **${n(cumul)}**`,
          `Elle est vendue **${n(prix)}**.`,
        ],
        questions: [
          { type: "nombre", id: "vnc", libelle: "Valeur nette ?", attendu: cout - cumul, decimales: 0 },
          { type: "nombre", id: "pv", libelle: "Plus-value (ou moins-value, en négatif) ?", attendu: prix - (cout - cumul), negatif: true, decimales: 0 },
        ],
      };
    }),
  }),

  // Acquisition à 100 %. Prix 100 à 2 000 (par 10) ; valeur comptable 30 à 80 % du prix ;
  // juste valeur entre la valeur comptable et le prix (bornes exclues).
  "FIN-CM2-08": ({ jeu }) => {
    const tirages = repeter(() => {
      const prix = entier(100, 2000, 10);
      const vc = Math.round((prix * entier(30, 80)) / 100);
      const jv = entier(vc + 1, prix - 1);
      return {
        donnees: [
          `Une société achète **100 %** d'une cible pour **${n(prix)}**.`,
          `Actifs et passifs identifiables de la cible : valeur comptable **${n(vc)}**, juste valeur **${n(jv)}**`,
        ],
        questions: [
          { type: "nombre", id: "ecart", libelle: "Écart de première consolidation ?", attendu: prix - vc, decimales: 0 },
          { type: "nombre", id: "evaluation", libelle: "Écarts d'évaluation ?", attendu: jv - vc, decimales: 0 },
          { type: "nombre", id: "goodwill", libelle: "Goodwill ?", attendu: prix - jv, decimales: 0 },
        ],
      };
    });
    if (jeu.question_suite) tirages[tirages.length - 1].conclusion = suiteEnTexte(jeu.question_suite);
    return { tirages };
  },

  // Dépense 50 à 5 000 (par 10) ; durée 3 à 8 ans ; on demande l'impact d'une année au hasard
  // (année 1 une fois sur trois au moins). Réponse arrondie à l'unité, tolérance 0,5.
  "FIN-CM2-10": ({ jeu }) => {
    const tirages = repeter(() => {
      const depense = entier(50, 5000, 10);
      const duree = entier(3, 8);
      const annee = Math.random() < 0.35 ? 1 : entier(2, duree);
      const amort = depense / duree;
      return {
        donnees: [
          `Une dépense de développement de **${n(depense)}** est capitalisée, puis amortie sur **${duree} ans** (à partir de l'année 1).`,
          "Impact sur le résultat, par rapport à une comptabilisation en charges :",
        ],
        questions: [{ type: "nombre", id: "impact", libelle: `Impact en année ${annee} (+ ou −) ?`, attendu: annee === 1 ? depense - amort : -amort, negatif: true, decimales: 1 }],
      };
    });
    if (jeu.question_suite) tirages[tirages.length - 1].conclusion = suiteEnTexte(jeu.question_suite);
    return { tirages };
  },
};

export default recettes;
