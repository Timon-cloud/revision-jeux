// Recettes des jeux CALCUL du CM1 de management financier (comptabilité).
// Choix d'interprétation non encore validés. Voir recettes/S1.ts pour la forme d'une recette.

import { ecrireNombre as n } from "../src/commun/nombres";
import { melanger } from "../src/commun/dom";
import { NB_TIRAGES, entier, questionEtReponse, tirerJusqua, type Recette, type Tirage } from "../src/jeux/calcul/recette";

const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);

/** « a → b ; c → d » (question de suite du .docx) → « a : b. c : d. », affiché après le dernier tirage. */
export const suiteEnTexte = (suite: string | null) =>
  (suite ?? "").split(" ; ").map((p) => p.split("→").map((x) => x.trim()).join(" : "))
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(". ") + ".";

const recettes: Record<string, Recette> = {
  // Apport 50 à 500 et emprunt 200 à 2 000 (par 10) ; 2 ou 3 achats parmi navire, marchandises,
  // nourriture, entrepôt, chariots, chacun de 5 à 40 % de la trésorerie, et toujours une trésorerie
  // restante d'au moins 10. Questions : trésorerie de départ, trésorerie restante, total du bilan.
  "FIN-CM1-05": () => ({
    tirages: repeter(() => {
      const apport = entier(50, 500, 10);
      const emprunt = entier(200, 2000, 10);
      const depart = apport + emprunt;
      const noms = melanger(["un navire", "des marchandises à vendre", "de la nourriture", "un entrepôt", "des chariots"]).slice(0, entier(2, 3));
      const achats = tirerJusqua(
        () => noms.map(() => Math.round((depart * entier(5, 40)) / 100 / 10) * 10),
        (a) => a.every((x) => x > 0) && a.reduce((s, x) => s + x, 0) <= depart - 10);
      const reste = depart - achats.reduce((s, x) => s + x, 0);
      return {
        donnees: [
          `Les associés apportent **${n(apport)}** ; la société emprunte **${n(emprunt)}** à une banque.`,
          `Elle achète ${noms.map((x, i) => `${x} (**${n(achats[i])}**)`).join(", ")}.`,
        ],
        questions: [
          { type: "nombre", id: "depart", libelle: "Trésorerie juste après le financement ?", attendu: depart, decimales: 0 },
          { type: "nombre", id: "reste", libelle: "Trésorerie restante après les achats ?", attendu: reste, decimales: 0 },
          { type: "nombre", id: "total", libelle: "Total du bilan après les achats ?", attendu: depart, decimales: 0 },
        ],
      };
    }),
  }),

  // CA 2 000 à 20 000 (par 10) ; 3 ou 4 charges d'exploitation de 3 à 15 % du CA, plus
  // l'amortissement du navire (4 ou 5 charges en tout) ; intérêts 50 à 800 ; navire 100 à 400,
  // amorti de 10 à 40 %, revendu entre 50 % et 150 % de sa valeur nette (plus- ou moins-value).
  // Capitaux propres initiaux 50 à 500. Les deux questions de suite du .docx sont posées
  // en choix à la fin du dernier tirage.
  "FIN-CM1-07": ({ jeu }) => {
    const tirages = repeter(() => {
      const ca = entier(2000, 20000, 10);
      const noms = melanger(["Coût des marchandises vendues", "Nourriture consommée", "Prime à l'équipage", "Salaire du capitaine", "Entretien du navire"]).slice(0, entier(3, 4));
      const charges = noms.map(() => Math.round((ca * entier(3, 15)) / 100));
      const navire = entier(100, 400, 10);
      const amort = Math.round((navire * entier(10, 40)) / 100);
      const vnc = navire - amort;
      const prix = tirerJusqua(() => Math.round((vnc * entier(50, 150)) / 100), (p) => p !== vnc);
      const interets = entier(50, 800);
      const cpInitiaux = entier(50, 500, 10);
      const pv = prix - vnc;
      const resultat = ca - charges.reduce((a, b) => a + b, 0) - amort - interets + pv;
      return {
        donnees: [
          `Chiffre d'affaires : **${n(ca)}**`,
          `Charges d'exploitation : ${noms.map((x, i) => `${x.toLowerCase()} **${n(charges[i])}**`).join(", ")}, amortissement du navire **${n(amort)}**`,
          `Intérêts payés au banquier : **${n(interets)}**`,
          `Le navire, acheté **${n(navire)}**, est revendu **${n(prix)}**.`,
          `Capitaux propres au départ : **${n(cpInitiaux)}**`,
        ],
        questions: [
          { type: "nombre", id: "pv", libelle: "Plus-value (ou moins-value, en négatif) de cession ?", attendu: pv, negatif: true, decimales: 0 },
          { type: "nombre", id: "resultat", libelle: "Résultat net ?", attendu: resultat, negatif: true, decimales: 0 },
          { type: "nombre", id: "cp", libelle: "Capitaux propres finaux ?", attendu: cpInitiaux + resultat, negatif: true, decimales: 0 },
        ],
      };
    });
    const etats = ["le bilan", "le compte de résultat", "le tableau des flux de trésorerie", "les annexes"];
    (jeu.question_suite ?? "").split(" ; ").forEach((partie, i) => {
      const { question, reponse } = questionEtReponse(partie);
      if (!reponse) return;
      tirages[tirages.length - 1].questions.push({ type: "choix", id: `suite${i}`, libelle: question,
        choix: etats.includes(reponse) ? etats : [...etats, reponse], bonne: reponse });
    });
    return { tirages };
  },

  // Actifs et passifs courants 1 000 à 30 000 ; dette CT et LT 100 à 25 000 (jamais 0, pour
  // pouvoir diviser) ; capitaux propres 500 à 10 000. La structure de la dette est demandée
  // en nombre décimal (dette CT / dette LT ; 0,09 pour « 1:11 »).
  "FIN-CM1-09": ({ jeu }) => {
    const tirages = repeter(() => {
      const ac = entier(1000, 30000, 10);
      const pc = entier(1000, 30000, 10);
      const ct = entier(100, 25000, 10);
      const lt = entier(100, 25000, 10);
      const cp = entier(500, 10000, 10);
      return {
        donnees: [
          `Actifs courants **${n(ac)}** ; passifs courants **${n(pc)}**`,
          `Dette financière à court terme **${n(ct)}** ; à long terme **${n(lt)}**`,
          `Capitaux propres **${n(cp)}**`,
        ],
        questions: [
          { type: "nombre", id: "cr", libelle: "Current ratio ?", attendu: ac / pc },
          { type: "nombre", id: "de", libelle: "Dette / capitaux propres ?", attendu: (ct + lt) / cp },
          { type: "nombre", id: "structure", libelle: "Structure de la dette (dette CT / dette LT) ?", attendu: ct / lt },
        ],
      };
    });
    if (jeu.question_suite) tirages[tirages.length - 1].conclusion = suiteEnTexte(jeu.question_suite);
    return { tirages };
  },
};

export default recettes;
