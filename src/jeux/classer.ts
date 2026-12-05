// CLASSER : remettre une liste dans l'ordre, par glisser-déposer ou avec les flèches,
// puis « Valider ». 1 point par élément bien placé ; les ex aequo sont justes
// à n'importe quelle place de leur groupe. Les valeurs s'affichent à la correction.

import Sortable from "sortablejs";
import { t } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import type { JeuClasser } from "../types";
import type { Moteur } from "./moteur";

interface Element {
  cle: string;
  element: string;
  valeurTexte: string;
  debut: number; // places acceptées (de 1 à n), plusieurs en cas d'ex aequo
  fin: number;
  li: HTMLElement;
}

/** Places acceptées pour chaque élément d'une liste déjà dans l'ordre attendu. */
export function placesAcceptees(valeurs: (number | null)[]): { debut: number; fin: number }[] {
  const res: { debut: number; fin: number }[] = [];
  let i = 0;
  while (i < valeurs.length) {
    let j = i;
    while (j + 1 < valeurs.length && valeurs[j + 1] !== null && valeurs[j + 1] === valeurs[i]) j++;
    for (let k = i; k <= j; k++) res.push({ debut: i + 1, fin: j + 1 });
    i = j + 1;
  }
  return res;
}

export const classer: Moteur<JeuClasser> = {
  consigneParDefaut: "Remets la liste dans l'ordre, puis valide.",

  monter(zone, jeu, ctx, cles) {
    const retenus = jeu.elements
      .map((e, i) => ({ ...e, cle: String(i) }))
      .filter((e) => !cles || cles.includes(e.cle));
    const places = placesAcceptees(retenus.map((e) => e.valeur));
    const elements: Element[] = retenus.map((e, i) => ({
      cle: e.cle, element: e.element, valeurTexte: e.valeur_texte, ...places[i], li: null as unknown as HTMLElement,
    }));

    let actif = false;
    const liste = h("ol", { class: "liste-classer" });
    const ordreActuel = () => [...liste.children].map((li) => elements.find((e) => e.li === li)!);
    const estJuste = (e: Element, position: number) => position >= e.debut && position <= e.fin;

    // Mélange qui ne donne pas déjà un ordre juste.
    let melange = melanger(elements);
    for (let essai = 0; essai < 30 && elements.length > 1 && melange.every((e, i) => estJuste(e, i + 1)); essai++) {
      melange = melanger(elements);
    }

    const deplacer = (e: Element, sens: -1 | 1) => {
      if (!actif) return;
      const voisin = sens < 0 ? e.li.previousElementSibling : e.li.nextElementSibling;
      if (!voisin) return;
      sens < 0 ? voisin.before(e.li) : voisin.after(e.li);
      (e.li.querySelector(sens < 0 ? ".monter" : ".descendre") as HTMLButtonElement).focus();
    };

    for (const e of melange) {
      const monter = h("button", { class: "fleche monter", type: "button", "aria-label": t("Monter {e}", { e: e.element }), disabled: true }, "▲");
      const descendre = h("button", { class: "fleche descendre", type: "button", "aria-label": t("Descendre {e}", { e: e.element }), disabled: true }, "▼");
      monter.addEventListener("click", () => deplacer(e, -1));
      descendre.addEventListener("click", () => deplacer(e, 1));
      e.li = h("li", { class: "ligne-classer" },
        h("span", { class: "poignee", "aria-hidden": "true" }, "⠿"),
        h("span", { class: "classer-texte" }, e.element),
        h("span", { class: "classer-valeur" }),
        h("span", { class: "fleches" }, monter, descendre));
      liste.append(e.li);
    }

    const valider = h("button", { class: "btn btn-principal", type: "button", disabled: true }, t("Valider"));
    valider.addEventListener("click", () => actif && ctx.fini());

    zone.append(
      jeu.critere ? h("p", { class: "critere" }, t("Critère : "), h("strong", {}, jeu.critere), jeu.sens ? ` — ${jeu.sens}` : "") : "",
      h("p", { class: "indication" }, t("Fais glisser les lignes, ou utilise les flèches. Les ex aequo sont acceptés dans les deux ordres.")),
      liste,
      h("div", { class: "actions" }, valider),
    );

    const sortable = Sortable.create(liste, {
      animation: 150, disabled: true, delay: 120, delayOnTouchOnly: true,
      filter: ".fleche", preventOnFilter: false, ghostClass: "fantome",
      forceFallback: true, fallbackClass: "carte-volante", // même mécanique à la souris qu'au doigt
    });

    return {
      total: elements.length,
      demarrer() {
        actif = true;
        sortable.option("disabled", false);
        liste.querySelectorAll("button").forEach((b) => (b.disabled = false));
        valider.disabled = false;
      },
      arreter() {
        actif = false;
        sortable.option("disabled", true);
        liste.querySelectorAll("button").forEach((b) => (b.disabled = true));
        valider.parentElement!.remove();
        const ordre = ordreActuel();
        let points = 0;
        const lignes = ordre.map((e, i) => {
          const position = i + 1;
          const ok = estJuste(e, position);
          if (ok) points++;
          const attendue = e.debut === e.fin ? `${e.debut}` : t("{a} à {b} (ex aequo)", { a: e.debut, b: e.fin });
          e.li.classList.add(ok ? "juste" : "faux-place");
          e.li.querySelector(".classer-valeur")!.textContent = e.valeurTexte;
          if (!ok) e.li.querySelector(".classer-texte")!.append(h("span", { class: "place-attendue" }, t(" → place {p}", { p: attendue })));
          return { cle: e.cle, attendu: t("{e} ({v}) : place {p}", { e: e.element, v: e.valeurTexte, p: attendue }), donne: ok ? undefined : t("placé en {p}", { p: position }), ok };
        });
        // Correction : la liste dans l'ordre attendu, en dessous.
        zone.append(h("div", { class: "ordre-attendu" },
          h("h3", {}, t("Ordre attendu")),
          h("ol", {}, elements.map((e) => h("li", {}, e.element, " ", h("span", { class: "classer-valeur" }, e.valeurTexte))))));
        // On garde l'ordre d'origine dans le détail des erreurs.
        lignes.sort((a, b) => Number(a.cle) - Number(b.cle));
        return { score: points, total: elements.length, lignes };
      },
    };
  },
};
