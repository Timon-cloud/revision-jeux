// RELIER : deux colonnes mélangées. On clique un élément, puis son partenaire
// (dans n'importe quel sens). Une paire trouvée du premier coup rapporte 1 point ;
// une tentative fausse marque la paire comme ratée, mais il faut quand même la trouver.

import { h, melanger } from "../commun/dom";
import type { JeuRelier } from "../types";
import type { Moteur } from "./moteur";

type Cote = "gauche" | "droite";

interface Paire {
  cle: string;
  gauche: string;
  droite: string;
  trouvee: boolean;
  ratee: boolean;
  essaiFaux?: string; // premier mauvais partenaire choisi
  boutons: Record<Cote, HTMLButtonElement>;
}

export const relier: Moteur<JeuRelier> = {
  consigneParDefaut: "Clique sur un élément, puis sur son partenaire dans l'autre colonne.",

  monter(zone, jeu, ctx, cles) {
    const paires: Paire[] = jeu.paires
      .map((p, i) => ({ ...p, cle: String(i), trouvee: false, ratee: false, boutons: {} as Paire["boutons"] }))
      .filter((p) => !cles || cles.includes(p.cle));

    let selection: { paire: Paire; cote: Cote } | null = null;
    let points = 0;
    let numero = 0; // numéro affiché sur chaque paire trouvée
    let actif = false;

    const colonnes: Record<Cote, HTMLElement> = {
      gauche: h("div", { class: "colonne gauche" }),
      droite: h("div", { class: "colonne droite" }),
    };
    for (const cote of ["gauche", "droite"] as Cote[]) {
      for (const p of melanger(paires)) {
        const bouton = h("button", { class: "etiquette-relier", type: "button" },
          h("span", { class: "pastille" }), h("span", {}, p[cote]));
        bouton.addEventListener("click", () => cliquer(p, cote));
        p.boutons[cote] = bouton;
        colonnes[cote].append(bouton);
      }
    }
    zone.append(h("div", { class: "relier" }, colonnes.gauche, colonnes.droite));

    const autre = (c: Cote): Cote => (c === "gauche" ? "droite" : "gauche");

    const marquerPaire = (p: Paire, classe: string) => {
      numero++;
      for (const c of ["gauche", "droite"] as Cote[]) {
        const b = p.boutons[c];
        b.classList.remove("choisie");
        b.classList.add(classe);
        b.disabled = true;
        b.querySelector(".pastille")!.textContent = String(numero);
      }
    };

    const secouer = (b: HTMLElement) => {
      b.classList.remove("faux");
      void b.offsetWidth;
      b.classList.add("faux");
    };

    function cliquer(p: Paire, cote: Cote) {
      if (!actif || p.trouvee) return;
      // Premier clic, ou nouveau clic dans la même colonne : on (re)choisit.
      if (!selection || selection.cote === cote) {
        selection?.paire.boutons[selection.cote].classList.remove("choisie");
        if (selection?.paire === p && selection.cote === cote) {
          selection = null; // second clic sur le même élément : on désélectionne
          return;
        }
        selection = { paire: p, cote };
        p.boutons[cote].classList.add("choisie");
        return;
      }
      // Deuxième clic dans l'autre colonne : on vérifie.
      const choisie = selection.paire;
      selection = null;
      if (choisie === p) {
        p.trouvee = true;
        if (!p.ratee) points++;
        marquerPaire(p, p.ratee ? "trouvee-apres-erreur" : "trouvee");
        ctx.score(points);
        if (paires.every((x) => x.trouvee)) ctx.fini();
      } else {
        // Erreur : elle compte pour l'élément choisi en premier.
        if (!choisie.ratee) {
          choisie.ratee = true;
          choisie.essaiFaux = p[cote];
        }
        choisie.boutons[autre(cote)].classList.remove("choisie");
        secouer(choisie.boutons[autre(cote)]);
        secouer(p.boutons[cote]);
      }
    }

    return {
      total: paires.length,
      demarrer() { actif = true; },
      arreter() {
        actif = false;
        selection?.paire.boutons[selection.cote].classList.remove("choisie");
        // Montre les paires non trouvées, numérotées pour voir qui va avec qui.
        paires.filter((p) => !p.trouvee).forEach((p) => marquerPaire(p, "manquee"));
        Object.values(colonnes).forEach((c) => c.querySelectorAll("button").forEach((b) => (b.disabled = true)));
        return {
          score: points,
          total: paires.length,
          lignes: paires.map((p) => ({
            cle: p.cle,
            attendu: `${p.gauche} ⇄ ${p.droite}`,
            donne: p.essaiFaux ? `${p.gauche} ⇄ ${p.essaiFaux}` : undefined,
            ok: p.trouvee && !p.ratee,
          })),
        };
      },
    };
  },
};
