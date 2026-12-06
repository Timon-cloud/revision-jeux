// Recettes des jeux CALCUL du CM3 de management financier (comptabilité).
// Choix d'interprétation non encore validés. Voir recettes/S1.ts pour la forme d'une recette.

import { ecrireNombre as n } from "../src/commun/nombres";
import { auHasard, entier, NB_TIRAGES, tirerJusqua, type Recette, type Tirage } from "../src/jeux/calcul/recette";
import { suiteEnTexte } from "./FIN-CM1";

const repeter = (tirer: () => Tirage): Tirage[] => Array.from({ length: NB_TIRAGES }, tirer);

export const RELATIONS = ["Contrôle (consolidation)", "Influence notable (mise en équivalence)", "Minorité passive (juste valeur)"];
const relation = (controle: number) => RELATIONS[controle > 50 ? 0 : controle >= 20 ? 1 : 2];

export interface Detention { de: string; dans: string; pct: number }

/** % de contrôle et % d'intérêt de M dans chaque société (les sociétés sont dans l'ordre de l'organigramme). */
export function pourcentages(societes: string[], detentions: Detention[]) {
  const controle: Record<string, number> = { M: 100 };
  const interet: Record<string, number> = { M: 100 };
  for (const s of societes) {
    const entrantes = detentions.filter((d) => d.dans === s);
    controle[s] = entrantes.filter((d) => d.de === "M" || controle[d.de] > 50).reduce((a, d) => a + d.pct, 0);
    interet[s] = entrantes.reduce((a, d) => a + (d.pct * interet[d.de]) / 100, 0);
  }
  return { controle, interet };
}

const recettes: Record<string, Recette> = {
  // Organigramme de M + 3 à 5 filiales (4 à 6 sociétés). Chaque filiale a 1 ou 2 détenteurs
  // parmi les sociétés au-dessus d'elle, détentions de 10 à 80 % par 5, jamais 50 % pile (100 % au plus en tout).
  // La société demandée a au moins un détenteur autre que M ; son % de contrôle n'est jamais
  // exactement 20 ou 50 (seuils). Relation : > 50 % contrôle, 20 à 50 % influence notable, < 20 % minorité passive.
  "FIN-CM3-03": () => ({
    tirages: repeter(() => {
      const { detentions, cible, controle, interet } = tirerJusqua(() => {
        const societes = Array.from({ length: entier(3, 5) }, (_, i) => `F${i + 1}`);
        const detentions: Detention[] = [];
        societes.forEach((s, i) => {
          const possibles = ["M", ...societes.slice(0, i)];
          const de1 = auHasard(possibles);
          const p1 = tirerJusqua(() => entier(10, 80, 5), (x) => x !== 50);
          detentions.push({ de: de1, dans: s, pct: p1 });
          const autres = possibles.filter((x) => x !== de1);
          if (autres.length && Math.random() < 0.5) {
            const p2 = entier(10, Math.min(80, 100 - p1), 5);
            if (p2 >= 10 && p2 !== 50) detentions.push({ de: auHasard(autres), dans: s, pct: p2 });
          }
        });
        const candidates = societes.filter((s) => detentions.some((d) => d.dans === s && d.de !== "M"));
        const cible = candidates.length ? auHasard(candidates) : "";
        return { societes, detentions, cible, ...pourcentages(societes, detentions) };
      }, (x) => x.cible !== "" && x.controle[x.cible] !== 20 && x.controle[x.cible] !== 50);
      return {
        donnees: detentions.map((d) => `**${d.de}** détient **${d.pct} %** de **${d.dans}**`),
        questions: [
          { type: "nombre", id: "controle", libelle: `% de contrôle de M dans ${cible} ?`, attendu: controle[cible], unite: "%" },
          { type: "choix", id: "relation", libelle: `Relation entre M et ${cible} ?`, choix: RELATIONS, bonne: relation(controle[cible]) },
          { type: "nombre", id: "interet", libelle: `% d'intérêt de M dans ${cible} ?`, attendu: interet[cible], unite: "%", decimales: 4 },
        ],
      };
    }),
  }),

  // % 20 à 50 ; coût 100 à 5 000 (par 10) ; résultat de la société −500 à 1 500 par 100 (jamais 0) :
  // la quote-part tombe toujours juste.
  "FIN-CM3-05": () => ({
    tirages: repeter(() => {
      const pct = entier(20, 50);
      const cout = entier(100, 5000, 10);
      const resultat = tirerJusqua(() => entier(-500, 1500, 100), (r) => r !== 0);
      const qp = (pct * resultat) / 100;
      return {
        donnees: [
          `Une entreprise achète **${pct} %** d'une société pour **${n(cout)}** (influence notable).`,
          resultat > 0 ? `La société publie un bénéfice de **${n(resultat)}**.` : `La société publie une perte de **${n(-resultat)}**.`,
        ],
        questions: [
          { type: "nombre", id: "titres", libelle: "Valeur des titres mis en équivalence ?", attendu: cout + qp, decimales: 0 },
          { type: "nombre", id: "cr", libelle: "Montant au compte de résultat (+ ou −) ?", attendu: qp, negatif: true, decimales: 0 },
        ],
      };
    }),
  }),

  // Bilans simplifiés et équilibrés de M et F (la trésorerie équilibre chaque bilan) ; montants par 20.
  // % de M : 55 à 100 par 5 (pour un goodwill entier) ; créance de M sur F 0 à 50 (par 10) ;
  // marque non reconnue 0 à 100 (par 20) ; titres = 1 à 2 fois la quote-part de l'actif net
  // de F à la juste valeur (capitaux propres + résultat + marque).
  // Le .docx enchaîne deux exemples (consolidation simple, puis acquisition) : ici, les mêmes
  // chiffres servent aux deux, comme dans le cours.
  "FIN-CM3-07": ({ jeu }) => {
    // Un bilan dont la trésorerie serait négative est retiré (tirerJusqua recommence).
    const tirages = repeter(() => tirerJusqua(() => {
      const v = (a: number, b: number) => entier(a, b, 20);
      const x = entier(0, 50, 10);
      const pct = entier(55, 100, 5);
      const marque = v(0, 100);
      const [kF, rF, fF, dF, iF, cF] = [v(100, 600), v(20, 200), v(60, 400) + x, v(0, 300), v(60, 500), v(60, 300)];
      const jvNet = kF + rF + marque;
      const titres = Math.round(((pct / 100) * jvNet * entier(10, 20)) / 10 / 10) * 10;
      const tF = kF + rF + fF + dF - iF - cF;
      const [kM, rM, fM, dM, iM, cM] = [v(300, 1500), v(20, 200), v(60, 400), v(0, 500), v(100, 800), v(60, 400) + x];
      const tM = kM + rM + fM + dM - iM - titres - cM;
      if (tF < 0 || tM < 0) return null;
      return {
        donnees: [
          `M détient **${pct} %** de F (titres : **${n(titres)}**). M a une créance de **${n(x)}** sur F.`,
          `**Bilan de M** — actif : immobilisations ${n(iM)}, titres de F ${n(titres)}, créances clients ${n(cM)}, trésorerie ${n(tM)} ; passif : capitaux propres ${n(kM)}, résultat ${n(rM)}, fournisseurs ${n(fM)}, dettes financières ${n(dM)}`,
          `**Bilan de F** — actif : immobilisations ${n(iF)}, créances clients ${n(cF)}, trésorerie ${n(tF)} ; passif : capitaux propres ${n(kF)}, résultat ${n(rF)}, fournisseurs ${n(fF)}, dettes financières ${n(dF)}`,
          `F possède une marque non reconnue dans son bilan, de juste valeur **${n(marque)}**.`,
        ],
        questions: [
          { type: "nombre", id: "cp", libelle: "Capitaux propres consolidés (hors résultat) ?", attendu: kM + kF - titres, negatif: true, decimales: 0 },
          { type: "nombre", id: "creances", libelle: "Créances clients consolidées ?", attendu: cM + cF - x, decimales: 0 },
          { type: "nombre", id: "fournisseurs", libelle: "Fournisseurs consolidés ?", attendu: fM + fF - x, decimales: 0 },
          { type: "nombre", id: "goodwill", libelle: "Goodwill (si M achète F aujourd'hui à ce prix) ?", attendu: titres - (pct / 100) * jvNet, decimales: 0 },
        ],
      } as Tirage;
    }, (t) => t !== null) as Tirage);
    if (jeu.question_suite) tirages[tirages.length - 1].conclusion = suiteEnTexte(jeu.question_suite);
    return { tirages };
  },

  // % de M 51 à 95 ; résultat de F 100 à 2 000 et capitaux propres de F (hors résultat) 100 à 5 000,
  // par 100 (montants entiers) ; résultat de M 50 à 2 000 ; capitaux propres consolidés
  // (hors résultat, avant partage) donnés : de 1 à 3 fois ceux de F.
  "FIN-CM3-08": ({ jeu }) => {
    const tirages = repeter(() => {
      const pct = entier(51, 95);
      const rF = entier(100, 2000, 100);
      const kF = entier(100, 5000, 100);
      const rM = entier(50, 2000, 10);
      const total = Math.round((kF * entier(10, 30)) / 10 / 10) * 10;
      const nciR = ((100 - pct) * rF) / 100;
      const nciK = ((100 - pct) * kF) / 100;
      return {
        donnees: [
          `M détient **${pct} %** de F.`,
          `Résultat de M **${n(rM)}** ; résultat de F **${n(rF)}**`,
          `Capitaux propres de F (hors résultat) **${n(kF)}** ; capitaux propres consolidés (hors résultat) **${n(total)}**`,
        ],
        questions: [
          { type: "nombre", id: "nciR", libelle: "Intérêts minoritaires dans le résultat ?", attendu: nciR, decimales: 0 },
          { type: "nombre", id: "groupeR", libelle: "Résultat consolidé, part du groupe ?", attendu: rM + rF - nciR, decimales: 0 },
          { type: "nombre", id: "nciK", libelle: "Intérêts minoritaires dans les capitaux propres ?", attendu: nciK, decimales: 0 },
          { type: "nombre", id: "groupeK", libelle: "Capitaux propres consolidés, part du groupe ?", attendu: total - nciK, negatif: true, decimales: 0 },
        ],
      };
    });
    if (jeu.question_suite) tirages[tirages.length - 1].conclusion = suiteEnTexte(jeu.question_suite);
    return { tirages };
  },
};

export default recettes;
