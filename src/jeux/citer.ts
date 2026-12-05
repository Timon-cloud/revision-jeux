// CITER : un champ de saisie, chaque bonne réponse vient se placer dans la grille.
// Avec « ordre : oui », seule la réponse suivante est acceptée.

import { t } from "../commun/langue";
import { h } from "../commun/dom";
import { candidats, ecart, normaliser } from "../commun/texte";
import type { JeuCiter } from "../types";
import type { Moteur } from "./moteur";

export const citer: Moteur<JeuCiter> = {
  consigneParDefaut: "Cite toutes les réponses avant la fin du temps.",

  chrono(jeu, cles) {
    if (!jeu.chrono) return null;
    if (!cles) return jeu.chrono;
    // En « erreurs seulement », temps réduit en proportion (au moins 20 s).
    return Math.max(20, Math.ceil((jeu.chrono * cles.length) / jeu.reponses.length));
  },

  monter(zone, jeu, ctx, cles) {
    // Les éléments à trouver, avec leur clé = position dans la liste d'origine.
    const elements = jeu.reponses
      .map((r, i) => ({ ...r, cle: String(i), trouve: false, case: null as unknown as HTMLElement }))
      .filter((e) => !cles || cles.includes(e.cle));

    const champ = h("input", {
      class: "saisie", type: "text", placeholder: t("Tape une réponse…"), enterkeyhint: "send", autocomplete: "off",
      autocapitalize: "off", autocorrect: "off", spellcheck: "false", "aria-label": t("Ta réponse"), disabled: true,
    });
    const message = h("p", { class: "message", "aria-live": "polite" });
    const grille = h("ol", { class: `grille-citer${jeu.ordre ? " ordonnee" : ""}` });
    for (const e of elements) {
      e.case = h("li", { class: "case" }, h("span", { class: "case-texte" }, ""));
      grille.append(e.case);
    }
    zone.append(
      h("div", { class: "zone-saisie" }, champ, message),
      h("p", { class: "indication" }, jeu.ordre ? t("Dans l'ordre ! ") : "",
        t("Une réponse exacte est validée toute seule ; une petite faute de frappe, avec Entrée.")),
      grille,
    );

    let points = 0;
    const restants = () => elements.filter((e) => !e.trouve);
    const marquerSuivante = () => {
      if (!jeu.ordre) return;
      elements.forEach((e) => e.case.classList.remove("suivante"));
      restants()[0]?.case.classList.add("suivante");
    };

    /**
     * La réponse acceptée pour cette saisie, ou rien.
     * `exacte` : sans faute de frappe tolérée (casse, accents et ponctuation restent ignorés).
     */
    const chercher = (saisie: string, parmi: typeof elements, exacte: boolean) => {
      let meilleur: (typeof elements)[number] | null = null;
      let meilleurEcart = Infinity;
      for (const e of parmi) {
        const d = ecart(saisie, e);
        if (d < meilleurEcart && (!exacte || d === 0)) [meilleur, meilleurEcart] = [e, d];
      }
      return meilleur;
    };
    const attendues = () => (jeu.ordre ? restants().slice(0, 1) : restants());

    const afficherMessage = (texte: string, classe = "") => {
      message.textContent = texte;
      message.className = `message ${classe}`;
    };

    const valider = (e: (typeof elements)[number]) => {
      e.trouve = true;
      e.case.classList.add("trouvee");
      e.case.querySelector(".case-texte")!.textContent = e.reponse;
      champ.value = "";
      afficherMessage("");
      points++;
      ctx.score(points);
      marquerSuivante();
      if (!restants().length) ctx.fini();
    };

    // Pendant la frappe : validation automatique seulement si la saisie est exacte,
    // pour ne pas couper un mot en cours de frappe.
    // Exception : si la saisie est aussi le début d'une réponse plus longue
    // (« coût » / « coût unitaire de production »), on attend la suite ou Entrée.
    champ.addEventListener("input", () => {
      const e = chercher(champ.value, attendues(), true);
      if (!e) return;
      const s = normaliser(champ.value);
      const debutDUneAutre = attendues().some((a) => candidats(a).some((c) => c.startsWith(s + " ")));
      if (!debutDUneAutre) valider(e);
    });

    // Entrée : on tolère alors les petites fautes de frappe.
    champ.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" || !champ.value.trim()) return;
      const e = chercher(champ.value, attendues(), false);
      if (e) return valider(e);
      // La saisie est refusée : on explique pourquoi.
      if (jeu.ordre && chercher(champ.value, restants(), false)) {
        afficherMessage(t("Bonne réponse, mais pas encore : respecte l'ordre."), "info");
      } else {
        afficherMessage(t("Pas dans la liste."), "erreur");
        champ.classList.remove("secoue");
        void champ.offsetWidth; // relance l'animation
        champ.classList.add("secoue");
      }
    });

    marquerSuivante();

    return {
      total: elements.length,
      demarrer() {
        champ.disabled = false;
        champ.focus();
      },
      arreter() {
        champ.disabled = true;
        champ.value = "";
        afficherMessage("");
        elements.forEach((e) => {
          e.case.classList.remove("suivante");
          if (!e.trouve) {
            e.case.classList.add("manquee");
            e.case.querySelector(".case-texte")!.textContent = e.reponse;
          }
        });
        return {
          score: points,
          total: elements.length,
          lignes: elements.map((e) => ({ cle: e.cle, attendu: e.reponse, ok: e.trouve })),
        };
      },
    };
  },
};
