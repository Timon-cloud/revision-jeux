// Recettes des jeux CALCUL de la séance 1 (Économie).
// Chaque recette traduit le champ « générateur » du .docx en règles de tirage.
// Les choix d'interprétation ont été validés un par un (décembre 2026).

import { ecrireNombre, lireNombre } from "../src/commun/nombres";
import {
  NB_TIRAGES, entier, questionEtReponse, tableaux, tirerJusqua,
  type Recette, type Tirage,
} from "../src/jeux/calcul/recette";
import { melanger } from "../src/commun/dom";

const n = ecrireNombre;
const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);

const recettes: Record<string, Recette> = {
  // ASK = sièges × km ; CASK = coût total / ASK.
  // CASK tiré de 0,04 à 0,16 € par pas de 0,01 ; coût affiché au centime.
  // Question de suite à 3 réponses (option b) : low cost jusqu'à 0,06,
  // compagnie de réseau à partir de 0,13, « entre les deux » sinon.
  "S1-19": ({ jeu }) => {
    const suite = questionEtReponse(jeu.question_suite);
    return {
      tirages: repeter(() => {
        const sieges = entier(150, 220);
        const km = entier(500, 2500, 10);
        const caskCentimes = entier(4, 16);
        const ask = sieges * km;
        const cout = (caskCentimes * ask) / 100;
        const categorie = caskCentimes <= 6 ? "low cost" : caskCentimes >= 13 ? "compagnie de réseau" : "entre les deux";
        return {
          donnees: [
            `Un avion de **${n(sieges)} sièges** vole sur **${n(km)} km**.`,
            `Le coût total du vol est de **${ecrireNombre(cout, 2, true)} €**.`,
          ],
          questions: [
            { type: "nombre", id: "ask", libelle: "ASK (sièges-km offerts) ?", attendu: ask },
            { type: "nombre", id: "cask", libelle: "CASK ?", attendu: caskCentimes / 100, unite: "€" },
            { type: "choix", id: "suite", libelle: suite.question, bonne: categorie,
              choix: ["low cost", "entre les deux", "compagnie de réseau"] },
          ],
        };
      }),
    };
  },

  // Marge unitaire = RSKO − CSKO, lue dans le tableau 2024 du cours (section du jeu).
  // 3 compagnies différentes par partie ; la colonne « Marge unitaire » sert de réponse.
  "S1-29": ({ jeu, seance }) => {
    const tableau = tableaux(seance, jeu.section).find((t) => t[0].includes("CSKO") && t[0].includes("RSKO"));
    if (!tableau) throw new Error("Tableau CSKO / RSKO introuvable dans la section du jeu");
    const [entete, ...lignes] = tableau;
    const col = (nom: string) => entete.findIndex((c) => c.startsWith(nom));
    const [iCie, iCsko, iRsko, iMarge] = [0, col("CSKO"), col("RSKO"), col("Marge")];
    return {
      tirages: melanger(lignes).slice(0, NB_TIRAGES).map((l) => {
        const marge = lireNombre(l[iMarge])!;
        return {
          donnees: [`**${l[iCie]}** — CSKO ${l[iCsko]} ; RSKO ${l[iRsko]}`],
          questions: [
            { type: "nombre", id: "marge", libelle: "Marge unitaire ?", attendu: marge, negatif: true },
            { type: "choix", id: "rentable", libelle: "La compagnie est-elle…", bonne:
                marge > 0 ? "rentable" : marge < 0 ? "déficitaire" : "à l'équilibre",
              choix: ["rentable", "à l'équilibre", "déficitaire"] },
          ],
        };
      }),
    };
  },

  // e = variation en % de Q / variation en % de P.
  // P de départ 50 à 500 (pas de 10) ; baisse 5 à 30 % ; hausse de Q 0 à 60 % ;
  // Q de départ 100 à 1 000 (pas de 100). Le signe ne compte pas.
  // Tirages où |e| = 1 relancés (aucune des 3 réponses ne conviendrait).
  "S1-32": ({ jeu }) => {
    const suite = questionEtReponse(jeu.question_suite);
    return {
      tirages: repeter(() => {
        const [baisse, hausse] = tirerJusqua(() => [entier(5, 30), entier(0, 60)], ([b, h]) => b !== h);
        const p0 = entier(50, 500, 10);
        const q0 = entier(100, 1000, 100);
        const p1 = (p0 * (100 - baisse)) / 100;
        const q1 = (q0 * (100 + hausse)) / 100;
        const e = hausse / -baisse;
        const nature = e === 0 ? "d'élasticité nulle" : Math.abs(e) > 1 ? "élastique" : "peu élastique";
        return {
          donnees: [
            `Le prix passe de **${n(p0)} €** à **${n(p1)} €**.`,
            `La quantité vendue passe de **${n(q0)}** à **${n(q1)}**.`,
          ],
          questions: [
            { type: "nombre", id: "e", libelle: "Élasticité-prix e ?", attendu: e, signeLibre: true, negatif: true },
            { type: "choix", id: "suite", libelle: suite.question, bonne: nature,
              choix: ["élastique", "peu élastique", "d'élasticité nulle"] },
          ],
        };
      }),
    };
  },

  // P = (a + N × c) / (N + 1).
  // a 100 à 500 (pas de 10) ; c = pourcentage entier de a entre 10 et 30 %, arrondi ; N 1 à 10.
  // La question de suite est posée une fois, à la fin, en QCM.
  "S1-40": ({ jeu }) => {
    const suite = questionEtReponse(jeu.question_suite);
    return {
      tirages: repeter(() => {
        const a = entier(100, 500, 10);
        const c = Math.round((a * entier(10, 30)) / 100);
        const N = entier(1, 10);
        return {
          donnees: [`Demande : prix maximal **a = ${n(a)}** ; coût marginal **c = ${n(c)}** ; **N = ${N}** firme${N > 1 ? "s" : ""}.`],
          questions: [{ type: "nombre", id: "prix", libelle: "Prix d'équilibre P ?", attendu: (a + N * c) / (N + 1) }],
        };
      }),
      finale: {
        type: "choix", id: "suite", libelle: suite.question, bonne: suite.reponse!, melanger: true,
        choix: [suite.reponse!, "vers le prix maximal a", "vers zéro", "il ne change pas"],
      },
    };
  },

  // Perte par siège-km si la compagnie historique s'aligne = son CASK − prix de l'entrant.
  // Centimes entiers : entrant 3 à 5 ; historique 8 à 14 ; prix strictement entre les deux.
  // « S'aligner ou sortir » n'est pas notée (toujours « sortir ») : conclusion affichée.
  "S1-43": ({ jeu }) => {
    const suite = questionEtReponse(jeu.question_suite);
    return {
      tirages: repeter(() => {
        const entrant = entier(3, 5);
        const historique = entier(8, 14);
        const prix = entier(entrant + 1, historique - 1);
        const perte = historique - prix;
        return {
          donnees: [
            `CASK de l'entrant : **${entrant} c** ; CASK de la compagnie historique : **${historique} c**.`,
            `Prix fixé par l'entrant : **${prix} c**.`,
          ],
          questions: [{ type: "nombre", id: "perte", unite: "c",
            libelle: "Combien la compagnie historique perdrait-elle par siège-km si elle s'alignait ?", attendu: perte }],
          conclusion: `Elle perdrait ${perte} c par siège-km : elle sort de la ligne.`,
        };
      }),
      finale: {
        type: "choix", id: "suite", libelle: suite.question, bonne: suite.reponse!, melanger: true,
        choix: [suite.reponse!, "innovation continue", "innovation disruptive au sens large", "prix prédateur"],
      },
    };
  },

  // Surplus = (a − prix payé) × Q / 2.
  // a 200 à 800 € (pas de 10) ; prix = pourcentage entier de a entre 20 et 60 %, arrondi à l'euro ;
  // Q 50 à 300 (pas de 10) : le surplus tombe toujours sur un nombre entier d'euros.
  "S1-55": () => ({
    tirages: repeter(() => {
      const a = entier(200, 800, 10);
      const prix = Math.round((a * entier(20, 60)) / 100);
      const q = entier(50, 300, 10);
      return {
        donnees: [`Prix maximal **a = ${n(a)} €** ; prix payé **${n(prix)} €** ; quantité **Q = ${n(q)}**.`],
        questions: [{ type: "nombre", id: "surplus", libelle: "Surplus des consommateurs ?", attendu: ((a - prix) * q) / 2, unite: "€" }],
      };
    }),
  }),
};

export default recettes;
