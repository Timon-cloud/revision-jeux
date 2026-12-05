// TRIER : des cartes à ranger dans des catégories.
// Deux façons de jouer : glisser la carte dans la catégorie, ou toucher la carte
// puis toucher la catégorie (plus pratique sur téléphone avec de longues cartes).
// Une carte bien rangée du premier coup rapporte 1 point ; une carte mal rangée
// revient dans la pioche et sera marquée en orange une fois bien placée.

import Sortable from "sortablejs";
import { t } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import type { JeuTrier } from "../types";
import type { Moteur } from "./moteur";

interface Carte {
  cle: string;
  texte: string;
  categorie: string;
  precision?: string;
  placee: boolean;
  ratee: boolean;
  essaiFaux?: string;
  el: HTMLElement;
}

export const trier: Moteur<JeuTrier> = {
  consigneParDefaut: "Range chaque carte dans la bonne catégorie.",

  monter(zone, jeu, ctx, cles) {
    const groupe = `trier-${jeu.id}`;
    const cartes: Carte[] = jeu.cartes
      .map((c, i) => ({ ...c, cle: String(i), placee: false, ratee: false, el: null as unknown as HTMLElement }))
      .filter((c) => !cles || cles.includes(c.cle));
    const parElement = new Map<HTMLElement, Carte>();

    let points = 0;
    let actif = false;
    let selection: Carte | null = null;

    // --- La pioche ----------------------------------------------------------
    const pioche = h("div", { class: "pioche" });
    for (const c of melanger(cartes)) {
      c.el = h("div", { class: "carte-trier", tabindex: "0", role: "button" }, c.texte);
      c.el.addEventListener("click", () => choisir(c));
      c.el.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); choisir(c); } });
      parElement.set(c.el, c);
      pioche.append(c.el);
    }

    // --- Les catégories -----------------------------------------------------
    const depots = new Map<string, HTMLElement>();
    const blocsCategories = jeu.categories.map((nom) => {
      const depot = h("div", { class: "depot" });
      depots.set(nom, depot);
      const bloc = h("div", { class: "categorie" }, h("p", { class: "categorie-nom" }, nom), depot);
      // Toucher une catégorie y range la carte choisie.
      bloc.addEventListener("click", (ev) => {
        if (selection && !(ev.target as HTMLElement).closest(".carte-trier.placee, .carte-trier.manquee")) placer(selection, nom);
      });
      return bloc;
    });

    zone.append(
      h("p", { class: "indication" }, jeu.nomCase === "case"
        ? t("Glisse une carte dans sa case, ou touche la carte puis la case.")
        : t("Glisse une carte dans sa catégorie, ou touche la carte puis la catégorie.")),
      h("div", { class: "pioche-cadre" }, pioche),
      h("div", { class: `categories n${jeu.categories.length}${jeu.enchainement ? " enchainement" : ""}` }, blocsCategories),
    );

    // --- Glisser-déposer (SortableJS) -----------------------------------------
    const options = {
      group: { name: groupe, pull: true, put: true },
      sort: false,
      animation: 150,
      disabled: true,
      delay: 120, delayOnTouchOnly: true, // sur téléphone : un léger appui avant de glisser, pour pouvoir défiler
      filter: ".placee, .manquee",
      ghostClass: "fantome",
      // Même mécanique à la souris qu'au doigt (le glisser natif du navigateur
      // perdait des dépôts sur ordinateur).
      forceFallback: true,
      fallbackClass: "carte-volante",
    };
    const sortables = [
      Sortable.create(pioche, options),
      ...jeu.categories.map((nom) =>
        Sortable.create(depots.get(nom)!, {
          ...options,
          group: { name: groupe, pull: false, put: true },
          onAdd: (evt) => {
            const c = parElement.get(evt.item as HTMLElement);
            if (c) placer(c, nom);
          },
        })),
    ];

    function choisir(c: Carte) {
      if (!actif || c.placee) return;
      selection?.el.classList.remove("choisie");
      selection = selection === c ? null : c;
      selection?.el.classList.add("choisie");
    }

    const secouer = (el: HTMLElement) => {
      el.classList.remove("faux");
      void el.offsetWidth;
      el.classList.add("faux");
    };

    function placer(c: Carte, categorie: string) {
      if (!actif || c.placee) return;
      c.el.classList.remove("choisie");
      selection = null;
      if (c.categorie === categorie) {
        c.placee = true;
        if (!c.ratee) points++;
        c.el.classList.add("placee", c.ratee ? "apres-erreur" : "juste");
        c.el.removeAttribute("tabindex");
        depots.get(categorie)!.append(c.el);
        ctx.score(points);
        if (cartes.every((x) => x.placee)) ctx.fini();
      } else {
        if (!c.ratee) {
          c.ratee = true;
          c.essaiFaux = categorie;
        }
        pioche.append(c.el); // la carte revient dans la pioche
        secouer(c.el);
        secouer(depots.get(categorie)!.parentElement!);
      }
    }

    return {
      total: cartes.length,
      demarrer() {
        actif = true;
        sortables.forEach((s) => s.option("disabled", false));
      },
      arreter() {
        actif = false;
        sortables.forEach((s) => s.option("disabled", true));
        selection?.el.classList.remove("choisie");
        // Les cartes restantes vont dans leur bonne catégorie, en rouge.
        cartes.filter((c) => !c.placee).forEach((c) => {
          c.el.classList.add("manquee");
          depots.get(c.categorie)!.append(c.el);
        });
        pioche.parentElement!.hidden = true;
        return {
          score: points,
          total: cartes.length,
          lignes: cartes.map((c) => ({
            cle: c.cle,
            attendu: `${c.texte} → ${c.categorie}${c.precision ? ` (${c.precision})` : ""}`,
            donne: c.essaiFaux ? `${c.texte} → ${c.essaiFaux}` : undefined,
            ok: c.placee && !c.ratee,
          })),
        };
      },
    };
  },
};
