// GRAPHIQUE : lire un graphique. L'image reste en haut ; les questions arrivent
// une par une en dessous, 1 point par question.
//  - QCM : la bonne réponse vient du .docx, les mauvaises de graphiques/<séance>.ts ;
//    les choix sont mélangés, un seul clic.
//  - Question sans mauvaises réponses : auto-évaluation (« Voir la réponse »,
//    puis « J'avais juste » / « J'avais faux »).

import { t } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import { urlImage } from "../donnees";
import type { JeuGraphique } from "../types";
import type { Moteur } from "./moteur";

// Toutes les listes de mauvaises réponses : graphiques/S1.ts, graphiques/S2.ts…
const fichiers = import.meta.glob<{ default: Record<string, string[][]> }>("../../graphiques/*.ts", { eager: true });
// Les identifiants de jeux sont uniques : on réunit tous les fichiers.
const DISTRACTEURS: Record<string, string[][]> = Object.assign({}, ...Object.values(fichiers).map((m) => m.default));
// Graphiques absents du cours (« image : à tracer ») : tracés à la main dans graphiques/<id>.svg.
const TRACES = import.meta.glob<string>("../../graphiques/*.svg", { query: "?raw", import: "default", eager: true });

interface Etat {
  cle: string;
  question: string;
  reponse: string;
  ok: boolean | null; // null : pas encore répondu
  donne?: string;
  el: HTMLElement;
  activer(): void;
  finir(): void;
}

export const graphique: Moteur<JeuGraphique> = {
  consigneParDefaut: "Observe le graphique, puis réponds aux questions.",

  monter(zone, jeu, ctx, cles) {
    const mauvaises = DISTRACTEURS[jeu.id] ?? [];
    let actif = false;
    let points = 0;

    const repondu = (e: Etat, ok: boolean, donne?: string) => {
      e.ok = ok;
      e.donne = donne;
      if (ok) points++;
      e.finir();
      ctx.score(points);
      suite();
    };

    const etats: Etat[] = jeu.questions
      .map((q, i) => ({ ...q, cle: String(i), autres: mauvaises[i] ?? [] }))
      .filter((q) => !cles || cles.includes(q.cle))
      .map((q, rang, liste) => {
        const titre = h("p", { class: "calcul-libelle" }, h("span", { class: "discret" }, `${rang + 1} / ${liste.length} · `), q.question);
        const el = h("section", { class: "question-graphique", hidden: rang > 0 }, titre);
        const e: Etat = { cle: q.cle, question: q.question, reponse: q.reponse, ok: null, el, activer() {}, finir() {} };

        if (q.autres.length) {
          // QCM
          const boutons = melanger([q.reponse, ...q.autres]).map((c) => {
            const b = h("button", { class: "choix-cas", type: "button", disabled: true }, c);
            b.addEventListener("click", () => actif && e.ok === null && repondu(e, c === q.reponse, c));
            return b;
          });
          el.append(h("div", { class: "liste-choix" }, boutons));
          e.activer = () => boutons.forEach((b) => (b.disabled = false));
          e.finir = () => boutons.forEach((b) => {
            b.disabled = true;
            b.classList.add(b.textContent === q.reponse ? "juste" : b.textContent === e.donne ? "faux-choix" : "eteint");
          });
        } else {
          // Auto-évaluation
          const voir = h("button", { class: "btn", type: "button", disabled: true }, t("Voir la réponse"));
          const reponse = h("p", { class: "explication", hidden: true }, q.reponse);
          const juste = h("button", { class: "btn", type: "button" }, t("J'avais juste"));
          const faux = h("button", { class: "btn", type: "button" }, t("J'avais faux"));
          const jugement = h("div", { class: "actions", hidden: true }, juste, faux);
          voir.addEventListener("click", () => { if (!actif) return; voir.remove(); reponse.hidden = false; jugement.hidden = false; });
          juste.addEventListener("click", () => actif && e.ok === null && repondu(e, true));
          faux.addEventListener("click", () => actif && e.ok === null && repondu(e, false));
          el.append(voir, reponse, jugement);
          e.activer = () => { voir.disabled = false; };
          e.finir = () => {
            voir.remove();
            jugement.remove();
            reponse.hidden = false;
            reponse.classList.add(e.ok ? "juste" : "faux-auto");
          };
        }
        return e;
      });

    const fichiersImages = jeu.images?.length ? jeu.images : jeu.image ? [jeu.image] : [];
    const images: HTMLElement[] = fichiersImages.map((f) =>
      h("a", { class: "graphique-image", href: urlImage(ctx.seance, f), target: "_blank", title: t("Agrandir") },
        h("img", { src: urlImage(ctx.seance, f), alt: jeu.titre ?? "Graphique" })));
    const trace = TRACES[`../../graphiques/${jeu.id}.svg`];
    if (trace) {
      const cadre = h("div", { class: "graphique-image graphique-trace" });
      cadre.innerHTML = trace;
      images.push(cadre);
    }
    zone.append(
      ...images,
      ...(fichiersImages.length ? [h("p", { class: "discret legende-image" }, t("Touche le graphique pour l'agrandir."))] : []),
      ...etats.map((e) => e.el),
    );

    function suite() {
      const prochaine = etats.find((e) => e.ok === null);
      if (!prochaine) return ctx.fini();
      prochaine.el.hidden = false;
      prochaine.activer();
    }

    return {
      total: etats.length,
      demarrer() { actif = true; suite(); },
      arreter() {
        actif = false;
        for (const e of etats) {
          e.el.hidden = false;
          if (e.ok === null) { e.ok = false; e.finir(); }
        }
        return {
          score: points,
          total: etats.length,
          lignes: etats.map((e) => ({
            cle: e.cle,
            attendu: `${e.question} → ${e.reponse}`,
            donne: e.ok ? undefined : e.donne,
            ok: e.ok === true,
          })),
        };
      },
    };
  },
};
