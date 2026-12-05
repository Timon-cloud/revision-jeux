// SCHEMA : un schéma du cours redessiné sans ses textes (schemas/<id>.svg) ;
// le joueur place les étiquettes dans les cases.
// Deux façons de jouer : glisser l'étiquette sur la case, ou toucher l'étiquette
// puis la case. Juste du premier coup : 1 point ; une étiquette posée au mauvais
// endroit revient dans la réserve et sera marquée en orange une fois bien placée.
// Les cases sont les <rect class="zone" data-etiquettes="…"> du SVG ; plusieurs
// numéros = étiquettes interchangeables (les 10 pétales de la fleur).
// À la fin, le schéma d'origine du cours s'affiche en dessous, pour comparer.

import { t } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import { urlImage } from "../donnees";
import type { JeuSchema } from "../types";
import type { Moteur } from "./moteur";

const DESSINS = import.meta.glob<string>("../../schemas/*.svg", { query: "?raw", import: "default", eager: true });
const dessin = (id: string) => DESSINS[`../../schemas/${id}.svg`];

interface Etiquette {
  i: number;
  texte: string;
  enJeu: boolean;
  placee: boolean;
  ratee: boolean;
  essaiFaux?: string;
  el: HTMLElement;
}

interface Case {
  accepte: number[];
  occupee: Etiquette | null;
  el: HTMLElement;
}

export const schema: Moteur<JeuSchema> = {
  consigneParDefaut: "Place chaque étiquette à sa place sur le schéma.",

  monter(zone, jeu, ctx, cles) {
    const svgTexte = dessin(jeu.id);
    if (!svgTexte) {
      zone.append(h("p", {}, `Le schéma schemas/${jeu.id}.svg n'est pas encore dessiné.`));
      return { total: 0, arreter: () => ({ score: 0, total: 0, lignes: [] }) };
    }
    let actif = false;
    let points = 0;
    let selection: Etiquette | null = null;

    // --- Le dessin et ses cases -------------------------------------------------
    const cadre = h("div", { class: "schema-cadre" });
    cadre.innerHTML = svgTexte;
    const svg = cadre.querySelector("svg")!;
    svg.classList.add("schema-svg");
    const [, , largeur, hauteur] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
    const cases: Case[] = [...svg.querySelectorAll<SVGRectElement>("rect.zone")].map((r) => {
      const n = (a: string) => Number(r.getAttribute(a));
      const el = h("div", { class: "case-schema", role: "button" });
      Object.assign(el.style, {
        left: `${(n("x") / largeur) * 100}%`, top: `${(n("y") / hauteur) * 100}%`,
        width: `${(n("width") / largeur) * 100}%`,
        // Hauteur minimale seulement : sur un petit écran, une longue étiquette agrandit sa case.
        // (en cqw : en % de la largeur du cadre, qui est à l'échelle du dessin)
        minHeight: `${(n("height") / largeur) * 100}cqw`,
      });
      const c: Case = { accepte: r.dataset.etiquettes!.split(/\s+/).map(Number), occupee: null, el };
      el.addEventListener("click", () => selection && placer(selection, c));
      cadre.append(el);
      return c;
    });

    // --- Les étiquettes ---------------------------------------------------------------
    const reserve = h("div", { class: "reserve-schema" });
    const etiquettes: Etiquette[] = jeu.etiquettes.map((e, i) => ({
      i, texte: e.etiquette, enJeu: !cles || cles.includes(String(i)), placee: false, ratee: false,
      el: h("div", { class: "etiquette-schema", role: "button", tabindex: "0" }, e.etiquette),
    }));
    const enJeu = etiquettes.filter((e) => e.enJeu);
    for (const e of melanger(enJeu)) {
      e.el.addEventListener("click", () => choisir(e));
      e.el.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); choisir(e); } });
      brancherGlisser(e);
      reserve.append(e.el);
    }
    // Étiquettes déjà sues (partie « erreurs seulement ») : posées d'office.
    for (const e of etiquettes.filter((x) => !x.enJeu)) poser(e, caseLibre(e)!, "deja-su");

    zone.append(
      h("p", { class: "indication" }, t("Glisse une étiquette sur sa case, ou touche l'étiquette puis la case.")),
      h("div", { class: "reserve-cadre" }, reserve),
      cadre,
    );

    function caseLibre(e: Etiquette) {
      return cases.find((c) => !c.occupee && c.accepte.includes(e.i));
    }

    function choisir(e: Etiquette) {
      if (!actif || e.placee) return;
      selection?.el.classList.remove("choisie");
      selection = selection === e ? null : e;
      selection?.el.classList.add("choisie");
      cadre.classList.toggle("en-choix", !!selection);
    }

    function poser(e: Etiquette, c: Case, classe: string) {
      e.placee = true;
      c.occupee = e;
      c.el.replaceChildren(e.texte);
      c.el.classList.add("occupee", classe);
      e.el.remove();
    }

    const secouer = (el: HTMLElement) => {
      el.classList.remove("faux");
      void el.offsetWidth;
      el.classList.add("faux");
    };

    function placer(e: Etiquette, c: Case) {
      if (!actif || e.placee || c.occupee) return;
      e.el.classList.remove("choisie");
      selection = null;
      cadre.classList.remove("en-choix");
      if (c.accepte.includes(e.i)) {
        if (!e.ratee) points++;
        poser(e, c, e.ratee ? "apres-erreur" : "juste");
        ctx.score(points);
        if (enJeu.every((x) => x.placee)) ctx.fini();
      } else {
        if (!e.ratee) {
          e.ratee = true;
          e.essaiFaux = jeu.etiquettes[c.accepte[0]].emplacement;
        }
        secouer(e.el);
        secouer(c.el);
      }
    }

    // Glisser au doigt ou à la souris : une copie suit le pointeur ; au lâcher,
    // la case sous le pointeur reçoit l'étiquette. Un simple toucher reste un « choix ».
    function brancherGlisser(e: Etiquette) {
      e.el.addEventListener("pointerdown", (ev) => {
        if (!actif || e.placee || ev.button > 0) return;
        const depart = { x: ev.clientX, y: ev.clientY };
        let copie: HTMLElement | null = null;
        const bouger = (m: PointerEvent) => {
          if (!copie && Math.hypot(m.clientX - depart.x, m.clientY - depart.y) < 8) return;
          if (!copie) {
            copie = e.el.cloneNode(true) as HTMLElement;
            copie.classList.add("carte-volante", "etiquette-volante");
            copie.style.width = `${e.el.offsetWidth}px`;
            document.body.append(copie);
            e.el.classList.add("fantome");
          }
          copie.style.left = `${m.clientX - e.el.offsetWidth / 2}px`;
          copie.style.top = `${m.clientY - 20}px`;
        };
        const lacher = (m: PointerEvent) => {
          window.removeEventListener("pointermove", bouger);
          window.removeEventListener("pointerup", lacher);
          window.removeEventListener("pointercancel", lacher);
          if (!copie) return; // simple toucher : géré par « click »
          copie.remove();
          e.el.classList.remove("fantome");
          // Évite que le « click » qui suit un glisser ne sélectionne l'étiquette.
          e.el.addEventListener("click", (c) => c.stopImmediatePropagation(), { capture: true, once: true });
          const sous = document.elementFromPoint(m.clientX, m.clientY)?.closest(".case-schema");
          const c = cases.find((x) => x.el === sous);
          if (c) placer(e, c);
        };
        window.addEventListener("pointermove", bouger);
        window.addEventListener("pointerup", lacher);
        window.addEventListener("pointercancel", lacher);
      });
    }

    return {
      total: enJeu.length,
      demarrer() { actif = true; },
      arreter() {
        actif = false;
        selection?.el.classList.remove("choisie");
        cadre.classList.remove("en-choix");
        for (const e of enJeu.filter((x) => !x.placee)) {
          const c = caseLibre(e);
          if (c) poser(e, c, "manquee");
          e.ratee = true; // pas de point
        }
        reserve.parentElement!.hidden = true;
        if (jeu.image) {
          zone.append(h("div", { class: "schema-origine" }, h("h3", {}, t("Le schéma du cours")),
            h("img", { src: urlImage(ctx.seance, jeu.image), alt: jeu.titre ?? "Schéma du cours" })));
        }
        return {
          score: points,
          total: enJeu.length,
          lignes: enJeu.map((e) => ({
            cle: String(e.i),
            attendu: `${e.texte} → ${jeu.etiquettes[e.i].emplacement}`,
            donne: e.essaiFaux ? `${e.texte} → ${e.essaiFaux}` : undefined,
            ok: !e.ratee,
          })),
        };
      },
    };
  },
};
