// CALCUL : des exercices de calcul aux nombres tirés au hasard à chaque partie.
//
// Les règles de tirage de chaque jeu sont dans recettes/<séance>.ts (une
// « recette » par jeu). Ce moteur affiche les tirages un par un :
//  - question numérique : on tape la réponse puis Entrée (ou « OK ») ; une seule
//    tentative, la bonne réponse s'affiche aussitôt si c'est faux ;
//  - question à choix : un seul clic.
// Le tirage suivant apparaît quand toutes les questions du précédent sont répondues ;
// la question finale éventuelle vient après le dernier tirage. 1 point par question.

import { t as traduire } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import { accepte, ecrireNombre, lireNombre } from "../commun/nombres";
import type { JeuCalcul, LigneCorrection } from "../types";
import type { Question, Recette } from "./calcul/recette";
import type { Moteur } from "./moteur";

// Toutes les recettes, quelle que soit la séance : recettes/S1.ts, recettes/S2.ts…
const fichiers = import.meta.glob<{ default: Record<string, Recette> }>(
  ["../../recettes/*.ts", "!../../recettes/*.test.ts"], { eager: true });
// Les identifiants de jeux sont uniques : on réunit tous les fichiers.
const RECETTES: Record<string, Recette> = Object.assign({}, ...Object.values(fichiers).map((m) => m.default));

export const trouverRecette = (id: string): Recette | undefined => RECETTES[id];

/** « **gras** » → <strong>gras</strong> */
const enrichir = (texte: string) =>
  texte.split(/\*\*(.+?)\*\*/).map((morceau, i) => (i % 2 ? h("strong", {}, morceau) : morceau));

interface Reponse {
  question: Question;
  tirage: number; // 0, 1, 2… ; -1 pour la question finale
  ok: boolean | null; // null : pas encore répondu
  donne?: string;
  el: HTMLElement;
  finir(): void; // bloque la question et montre la correction
  activer(): void;
}

const texteAttendu = (q: Question) =>
  q.type === "choix" ? q.bonne : `${ecrireNombre(q.attendu, q.decimales ?? 2)}${q.unite ? ` ${q.unite}` : ""}`;

export const calcul: Moteur<JeuCalcul> = {
  consigneParDefaut: "Calcule, puis tape ta réponse et appuie sur Entrée.",

  monter(zone, jeu, ctx, cles) {
    const recette = trouverRecette(jeu.id);
    if (!recette) {
      zone.append(h("p", {}, `Recette introuvable pour ${jeu.id} dans recettes/${ctx.seance.seance}.ts.`));
      return { total: 0, arreter: () => ({ score: 0, total: 0, lignes: [] }) };
    }
    const partie = recette({ jeu, seance: ctx.seance });
    // « Rejouer seulement mes erreurs » : de nouveaux nombres, mais seulement les questions ratées.
    const garder = (q: Question) => !cles || cles.includes(q.id);

    let actif = false;
    let points = 0;
    const reponses: Reponse[] = [];
    const blocs: HTMLElement[] = []; // un bloc par tirage (+ la question finale), montrés au fur et à mesure

    const repondu = (r: Reponse, ok: boolean, donne: string) => {
      r.ok = ok;
      r.donne = donne;
      if (ok) points++;
      r.finir();
      ctx.score(points);
      suite();
    };

    function questionNombre(q: Extract<Question, { type: "nombre" }>, tirage: number): Reponse {
      const champ = h("input", {
        class: "calcul-saisie", type: "text", autocomplete: "off", autocorrect: "off", spellcheck: "false",
        inputmode: q.negatif ? "text" : "decimal", enterkeyhint: "done", disabled: true, "aria-label": q.libelle,
      });
      const ok = h("button", { class: "btn", type: "button", disabled: true }, "OK");
      const message = h("span", { class: "calcul-message" });
      const el = h("div", { class: "calcul-question" },
        h("label", {}, q.libelle),
        h("div", { class: "calcul-ligne" }, champ, q.unite ? h("span", { class: "calcul-unite" }, q.unite) : null, ok),
        message);
      const r: Reponse = {
        question: q, tirage, ok: null, el,
        activer() { champ.disabled = false; ok.disabled = false; champ.focus(); },
        finir() {
          champ.disabled = true;
          ok.remove();
          if (r.ok) {
            champ.classList.add("juste");
            message.replaceChildren("✓");
          } else {
            champ.classList.add("faux-calcul");
            message.replaceChildren(traduire("Réponse : "), h("strong", {}, texteAttendu(q)));
          }
        },
      };
      const valider = () => {
        if (!actif || r.ok !== null) return;
        if (!champ.value.trim()) return;
        const v = lireNombre(champ.value);
        if (v === null) {
          message.textContent = traduire("Écris un nombre (ex. 0,04 ou 15 000).");
          return;
        }
        repondu(r, accepte(v, q.attendu, q.tolerance === undefined ? jeu.tolerance : q.tolerance, q.signeLibre), champ.value.trim());
      };
      champ.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); valider(); } });
      ok.addEventListener("click", valider);
      return r;
    }

    function questionChoix(q: Extract<Question, { type: "choix" }>, tirage: number): Reponse {
      const boutons = (q.melanger ? melanger(q.choix) : q.choix).map((c) =>
        h("button", { class: "choix-cas", type: "button", disabled: true }, c));
      const el = h("div", { class: "calcul-question" }, h("p", { class: "calcul-libelle" }, q.libelle),
        h("div", { class: "liste-choix calcul-choix" }, boutons));
      const r: Reponse = {
        question: q, tirage, ok: null, el,
        activer() { boutons.forEach((b) => (b.disabled = false)); },
        finir() {
          boutons.forEach((b) => {
            b.disabled = true;
            if (b.textContent === q.bonne) b.classList.add("juste");
            else if (b.textContent === r.donne) b.classList.add("faux-choix");
            else b.classList.add("eteint");
          });
        },
      };
      boutons.forEach((b) => b.addEventListener("click", () => {
        if (actif && r.ok === null) repondu(r, b.textContent === q.bonne, b.textContent!);
      }));
      return r;
    }

    const creer = (q: Question, tirage: number) =>
      q.type === "nombre" ? questionNombre(q, tirage) : questionChoix(q, tirage);

    // --- Construction des blocs -------------------------------------------
    const tirages = partie.tirages.map((t) => ({ ...t, questions: t.questions.filter(garder) }))
      .filter((t) => t.questions.length);
    tirages.forEach((t, i) => {
      const rs = t.questions.map((q) => creer(q, i));
      reponses.push(...rs);
      const conclusion = t.conclusion ? h("p", { class: "calcul-conclusion", hidden: true }, t.conclusion) : null;
      blocs.push(h("section", { class: "calcul-tirage", hidden: i > 0 },
        h("h3", {}, traduire("Tirage {i} / {n}", { i: i + 1, n: tirages.length })),
        h("div", { class: "enonce" }, t.donnees.map((d) => h("p", {}, enrichir(d)))),
        rs.map((r) => r.el),
        conclusion));
    });
    if (partie.finale && garder(partie.finale)) {
      const r = creer(partie.finale, -1);
      reponses.push(r);
      blocs.push(h("section", { class: "calcul-tirage", hidden: blocs.length > 0 }, h("h3", {}, traduire("Pour finir")), r.el));
    }

    zone.append(
      ...(jeu.formule ? [h("p", { class: "indication" }, traduire("Formule : "), h("strong", {}, jeu.formule))] : []),
      ...blocs,
    );

    // Passe à la question suivante (ou au tirage suivant) ; fin de partie quand tout est répondu.
    function suite() {
      const prochaine = reponses.find((r) => r.ok === null);
      blocs.forEach((b, i) => {
        // Conclusion d'un tirage dont toutes les questions sont répondues.
        if (reponses.filter((r) => r.tirage === i).every((r) => r.ok !== null)) {
          b.querySelector<HTMLElement>(".calcul-conclusion")?.removeAttribute("hidden");
        }
      });
      if (!prochaine) return ctx.fini();
      const bloc = blocs[prochaine.tirage === -1 ? blocs.length - 1 : prochaine.tirage];
      if (bloc.hidden) {
        bloc.hidden = false;
        bloc.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      prochaine.activer();
    }

    return {
      total: reponses.length,
      demarrer() {
        actif = true;
        suite();
      },
      arreter() {
        actif = false;
        // Abandon : tout est dévoilé, les questions sans réponse comptent comme fausses.
        for (const r of reponses) {
          if (r.ok === null) { r.ok = false; r.finir(); }
        }
        blocs.forEach((b) => {
          b.hidden = false;
          b.querySelector<HTMLElement>(".calcul-conclusion")?.removeAttribute("hidden");
        });
        const lignes: LigneCorrection[] = reponses.map((r) => ({
          cle: r.question.id,
          attendu: `${r.tirage >= 0 ? `Tirage ${r.tirage + 1} — ` : ""}${r.question.libelle} ${texteAttendu(r.question)}`,
          donne: r.ok ? undefined : r.donne,
          ok: r.ok === true,
        }));
        return { score: points, total: reponses.length, lignes };
      },
    };
  },
};
