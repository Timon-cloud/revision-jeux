// CAS : un énoncé, puis un QCM. Une seule réponse possible ; l'explication s'affiche ensuite.
//
// Les choix sont mélangés et affichés SANS lettre pendant la question (sinon la bonne
// réponse serait toujours au même endroit). Après la réponse, chaque choix reprend sa
// lettre d'origine, pour que l'explication (« D est faux ») reste juste.

import { t } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import type { JeuCas } from "../types";
import type { Moteur } from "./moteur";

export const cas: Moteur<JeuCas> = {
  consigneParDefaut: "Lis le cas, puis choisis la bonne réponse.",

  monter(zone, jeu, ctx) {
    let actif = false;
    let reponse: { lettre: string; texte: string } | null = null;
    const bonne = jeu.choix.find((c) => c.lettre === jeu.bonne)!;

    const boutons = melanger(jeu.choix).map((c) => {
      const b = h("button", { class: "choix-cas", type: "button", disabled: true },
        h("span", { class: "lettre-cas" }), h("span", {}, c.texte));
      b.addEventListener("click", () => {
        if (!actif) return;
        reponse = c;
        ctx.score(c.lettre === jeu.bonne ? 1 : 0);
        ctx.fini();
      });
      return { c, b };
    });
    const explication = h("div", { class: "explication", hidden: true },
      h("h3", {}, t("Explication")), h("p", {}, jeu.explication ?? ""));

    zone.append(
      h("div", { class: "enonce" }, jeu.enonce ?? ""),
      h("div", { class: "liste-choix" }, boutons.map((x) => x.b)),
      explication,
    );

    return {
      total: 1,
      demarrer() {
        actif = true;
        boutons.forEach((x) => (x.b.disabled = false));
      },
      arreter() {
        actif = false;
        for (const { c, b } of boutons) {
          b.disabled = true;
          b.querySelector(".lettre-cas")!.textContent = `${c.lettre})`;
          if (c.lettre === jeu.bonne) b.classList.add("juste");
          else if (c === reponse) b.classList.add("faux-choix");
          else b.classList.add("eteint");
        }
        explication.hidden = !jeu.explication;
        const ok = reponse?.lettre === jeu.bonne;
        return {
          score: ok ? 1 : 0,
          total: 1,
          lignes: [{
            cle: "0",
            attendu: `${bonne.lettre}) ${bonne.texte}`,
            donne: reponse && !ok ? `${reponse.lettre}) ${reponse.texte}` : undefined,
            ok,
          }],
        };
      },
    };
  },
};
