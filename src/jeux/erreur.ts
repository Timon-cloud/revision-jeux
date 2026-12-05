// ERREUR : un texte où chaque mot est cliquable. Le joueur sélectionne les mots
// qui lui semblent faux, puis valide.
//  - un passage faux est trouvé si au moins un de ses mots est sélectionné ;
//  - chaque suite de mots sélectionnés hors des passages faux est une fausse alerte
//    et retire un point (sinon il suffirait de tout cliquer).
// À la correction, chaque passage faux est surligné et sa correction s'affiche.

import { t } from "../commun/langue";
import { h } from "../commun/dom";
import type { JeuErreur } from "../types";
import type { Moteur } from "./moteur";

/** Forme de même longueur que le texte, pour chercher un passage (casse, apostrophes). */
const pourChercher = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/ | /g, " ");

export interface Morceau {
  texte: string;
  mot: boolean; // cliquable
  erreur: number | null; // index du passage faux qui contient ce morceau
}

/** Découpe le texte en mots et séparateurs, en notant à quel passage faux chacun appartient. */
export function decouper(texte: string, passages: string[]): { morceaux: Morceau[]; introuvables: number[] } {
  const zones: { debut: number; fin: number; i: number }[] = [];
  const introuvables: number[] = [];
  const cherche = pourChercher(texte);
  passages.forEach((p, i) => {
    const pos = cherche.indexOf(pourChercher(p));
    if (pos < 0) introuvables.push(i);
    else zones.push({ debut: pos, fin: pos + p.length, i });
  });
  const morceaux: Morceau[] = [];
  for (const m of texte.matchAll(/[\p{L}\p{N}'’-]+|[^\p{L}\p{N}'’-]+/gu)) {
    const debut = m.index!;
    const mot = /[\p{L}\p{N}]/u.test(m[0]);
    const zone = zones.find((z) => debut >= z.debut && debut < z.fin);
    morceaux.push({ texte: m[0], mot, erreur: zone ? zone.i : null });
  }
  return { morceaux, introuvables };
}

export const erreur: Moteur<JeuErreur> = {
  consigneParDefaut: "Clique sur les passages faux, puis valide.",

  monter(zone, jeu, ctx, cles) {
    const texte = jeu.texte ?? "";
    const { morceaux, introuvables } = decouper(texte, jeu.erreurs.map((e) => e.passage));
    // « Rejouer mes erreurs » : seuls les passages manqués comptent ; si les seules
    // erreurs étaient des fausses alertes, on rejoue tout le texte.
    const passagesARejouer = cles?.filter((c) => /^\d+$/.test(c)) ?? [];
    const enJeu = jeu.erreurs.map((_, i) => !passagesARejouer.length || passagesARejouer.includes(String(i)));
    let actif = false;

    const spans = morceaux.map((m) => {
      if (!m.mot) return h("span", {}, m.texte);
      const s = h("span", { class: "mot-cliquable", role: "button", tabindex: "-1" }, m.texte);
      // Passage déjà trouvé (partie « erreurs seulement ») : affiché d'office.
      if (m.erreur !== null && !enJeu[m.erreur]) s.className = "mot-deja-su";
      else s.addEventListener("click", () => actif && s.classList.toggle("selectionne"));
      return s;
    });
    const nb = enJeu.filter(Boolean).length;
    const valider = h("button", { class: "btn btn-principal", type: "button", disabled: true }, t("Valider"));
    valider.addEventListener("click", () => actif && ctx.fini());
    const corrections = h("ol", { class: "corrections" });

    zone.append(
      h("p", { class: "indication" }, t(nb > 1 ? "{n} erreurs à trouver. Clique sur les mots faux (un mot suffit par erreur) ; un clic sur un mot juste coûte un point."
        : "{n} erreur à trouver. Clique sur les mots faux (un mot suffit par erreur) ; un clic sur un mot juste coûte un point.", { n: nb })),
      h("p", { class: "texte-erreur" }, spans),
      h("div", { class: "actions" }, valider),
      corrections,
    );

    return {
      total: nb,
      demarrer() { actif = true; valider.disabled = false; },
      arreter() {
        actif = false;
        valider.parentElement!.remove();
        const selection = spans.map((s) => s.classList.contains("selectionne"));
        const trouvee = jeu.erreurs.map((_, i) => morceaux.some((m, k) => m.erreur === i && selection[k]));

        // Fausses alertes : suites de mots sélectionnés hors des passages faux.
        const faussesAlertes: string[] = [];
        let enCours: string[] = [];
        morceaux.forEach((m, k) => {
          if (m.mot && m.erreur === null && selection[k]) {
            enCours.push(m.texte);
            spans[k].classList.add("fausse-alerte");
          } else if (m.mot || m.erreur !== null) {
            if (enCours.length) faussesAlertes.push(enCours.join(" "));
            enCours = [];
          }
        });
        if (enCours.length) faussesAlertes.push(enCours.join(" "));

        // Surlignage des passages faux et numéro de renvoi vers leur correction.
        jeu.erreurs.forEach((e, i) => {
          const idx = morceaux.map((m, k) => (m.erreur === i ? k : -1)).filter((k) => k >= 0);
          const classe = !enJeu[i] ? "passage-deja-su" : trouvee[i] ? "passage-trouve" : "passage-manque";
          idx.forEach((k) => { spans[k].className = classe; });
          if (idx.length) spans[idx.at(-1)!].append(h("sup", { class: "renvoi" }, String(i + 1)));
          corrections.append(h("li", { class: classe },
            h("span", { class: "passage-cite" }, `« ${e.passage} »`), " → ", e.correction,
            introuvables.includes(i) ? h("em", {}, t(" (passage introuvable dans le texte)")) : null));
        });

        const trouveesEnJeu = jeu.erreurs.filter((_, i) => enJeu[i] && trouvee[i]).length;
        const points = Math.max(0, trouveesEnJeu - faussesAlertes.length);
        return {
          score: points,
          total: nb,
          lignes: [
            ...jeu.erreurs.map((e, i) => ({ cle: String(i), attendu: `« ${e.passage} » → ${e.correction}`, ok: trouvee[i] }))
              .filter((_, i) => enJeu[i]),
            ...faussesAlertes.map((f, k) => ({ cle: `alerte-${k}`, attendu: t("« {f} » n'était pas faux (−1 point)", { f }), ok: false })),
          ],
        };
      },
    };
  },
};
