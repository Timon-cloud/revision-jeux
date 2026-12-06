// Recettes des jeux CALCUL du cours 4 de géopolitique (choix d'interprétation non encore validés).
// Voir recettes/S1.ts pour la forme d'une recette.

import { ecrireNombre as n } from "../src/commun/nombres";
import { NB_TIRAGES, entier, questionEtReponse, tirerJusqua, type Recette, type Tirage } from "../src/jeux/calcul/recette";

const recettes: Record<string, Recette> = {
  // Exportations et importations de A avec B : 5 à 200 chacune ; commerce total de A :
  // 100 à 2 000, toujours supérieur au commerce bilatéral. Réponse en %, tolérance 0,5 point.
  // La question de suite du .docx est posée après le dernier tirage, en choix, avec son explication.
  "GEO-C4-11": ({ jeu }) => {
    const suite = questionEtReponse(jeu.question_suite);
    const tirages: Tirage[] = Array.from({ length: NB_TIRAGES }, () => {
      const [x, m, total] = tirerJusqua(() => [entier(5, 200), entier(5, 200), entier(100, 2000, 10)], ([a, b, t]) => t > a + b);
      return {
        donnees: [
          `A exporte **${n(x)}** vers B et importe **${n(m)}** de B.`,
          `Le commerce total de A (exportations + importations) vaut **${n(total)}**.`,
        ],
        questions: [{ type: "nombre", id: "dependance", libelle: "Dépendance relative de A envers B ?", attendu: ((x + m) / total) * 100, unite: "%", decimales: 1 }],
      };
    });
    if (suite.reponse) {
      const dernier = tirages[tirages.length - 1];
      // La bonne réponse est le début de la réponse du .docx (« il augmente : … »).
      const bonne = suite.reponse.split(":")[0].trim();
      const choix = ["il augmente", "il baisse", "il ne change pas"];
      dernier.questions.push({ type: "choix", id: "suite", libelle: suite.question,
        choix: choix.includes(bonne) ? choix : [bonne, ...choix], bonne });
      dernier.conclusion = suite.reponse;
    }
    return { tirages };
  },
};

export default recettes;
