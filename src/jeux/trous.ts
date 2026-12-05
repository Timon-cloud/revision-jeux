// TROUS : texte à trous. Deux modes, choisis avant de commencer :
//  - saisie libre : on tape le mot dans chaque case ;
//  - choix : on clique une case, puis un mot parmi les mots retirés + les distracteurs.
// Un trou rempli sans erreur rapporte 1 point ; une tentative fausse le marque comme raté.

import { t as traduire } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import { ecartTrou } from "../commun/texte";
import type { JeuTrous } from "../types";
import type { Moteur } from "./moteur";

interface Trou {
  cle: string;
  attendu: string;
  avant: string; // quelques mots avant le trou, pour la correction
  enJeu: boolean; // false : déjà su (partie « erreurs seulement »), affiché d'office
  trouve: boolean;
  ratee: boolean;
  essaiFaux?: string;
  el: HTMLElement;
  champ?: HTMLInputElement;
}

export const trous: Moteur<JeuTrous> = {
  consigneParDefaut: "Complète le texte.",
  reglage: {
    libelle: "Mode de jeu",
    options: [
      { valeur: "saisie", libelle: "Saisie libre" },
      { valeur: "choix", libelle: "Choix parmi des mots" },
    ],
  },

  monter(zone, jeu, ctx, cles, reglage) {
    const modeChoix = reglage === "choix";
    const liste: Trou[] = [];
    let points = 0;
    let actif = false;
    let caseActive: Trou | null = null;

    // --- Le texte, avec ses trous --------------------------------------------
    const paragraphes = jeu.textes.map((segments) => {
      const p = h("p", { class: "texte-trous" });
      let contexte = "";
      for (const seg of segments) {
        if ("texte" in seg) {
          p.append(seg.texte);
          contexte += seg.texte;
          continue;
        }
        const t: Trou = {
          cle: String(liste.length),
          attendu: seg.trou,
          avant: contexte.split(/\s+/).slice(-6).join(" "),
          enJeu: !cles || cles.includes(String(liste.length)),
          trouve: false,
          ratee: false,
          el: h("span", { class: "trou" }),
        };
        contexte += seg.trou;
        liste.push(t);
        if (!t.enJeu) {
          t.el.classList.add("deja-su");
          t.el.textContent = t.attendu;
        } else if (modeChoix) {
          t.el.classList.add("trou-choix");
          t.el.setAttribute("role", "button");
          t.el.setAttribute("tabindex", "0");
          t.el.style.minWidth = `${Math.max(3, t.attendu.length * 0.55)}em`;
          t.el.addEventListener("click", () => activer(t));
        } else {
          t.champ = h("input", {
            class: "trou-saisie", type: "text", autocomplete: "off", autocapitalize: "off",
            autocorrect: "off", spellcheck: "false", enterkeyhint: "next", disabled: true,
            "aria-label": traduire("Trou {n}", { n: liste.length }),
          });
          t.champ.style.width = `${Math.max(3, t.attendu.length * 0.62 + 1.2)}em`;
          t.el.append(t.champ);
          brancherSaisie(t);
        }
        p.append(t.el);
      }
      return p;
    });
    const enJeu = liste.filter((t) => t.enJeu);

    // --- Mode choix : la banque de mots ----------------------------------------
    const banque = h("div", { class: "banque" });
    if (modeChoix) {
      const mots = melanger([...enJeu.map((t) => t.attendu), ...jeu.distracteurs]);
      for (const mot of mots) {
        const b = h("button", { class: "mot", type: "button", disabled: true }, mot);
        b.addEventListener("click", () => choisirMot(mot, b));
        banque.append(b);
      }
    }

    zone.append(
      h("div", { class: "texte-trous-cadre" }, paragraphes),
      modeChoix
        ? h("div", { class: "banque-cadre" },
            h("p", { class: "indication" }, traduire("Touche une case, puis le mot qui va dedans.")), banque)
        : h("p", { class: "indication" },
            traduire("Une réponse exacte est validée toute seule ; une petite faute de frappe, avec Entrée.")),
    );

    // --- Commun aux deux modes ---------------------------------------------------
    const secouer = (el: HTMLElement) => {
      el.classList.remove("faux");
      void el.offsetWidth;
      el.classList.add("faux");
    };
    const suivant = (depuis: Trou) => {
      const i = enJeu.indexOf(depuis);
      return [...enJeu.slice(i + 1), ...enJeu.slice(0, i)].find((t) => !t.trouve) ?? null;
    };
    const reussir = (t: Trou) => {
      t.trouve = true;
      if (!t.ratee) points++;
      t.el.classList.remove("active", "faux", "trou-choix");
      t.el.classList.add(t.ratee ? "apres-erreur" : "juste");
      t.el.replaceChildren(t.attendu);
      t.el.removeAttribute("tabindex");
      ctx.score(points);
      if (enJeu.every((x) => x.trouve)) return ctx.fini();
      const s = suivant(t);
      if (s) modeChoix ? activer(s) : s.champ?.focus();
    };
    const rater = (t: Trou, essai: string) => {
      if (!t.ratee) {
        t.ratee = true;
        t.essaiFaux = essai;
      }
      secouer(t.el);
    };

    // --- Mode saisie ----------------------------------------------------------------
    function brancherSaisie(t: Trou) {
      const champ = t.champ!;
      // Validation automatique d'une réponse exacte, pendant la frappe.
      champ.addEventListener("input", () => {
        if (ecartTrou(champ.value, t.attendu) === 0) reussir(t);
      });
      // Entrée : petites fautes tolérées ; sinon c'est une erreur.
      champ.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter") return;
        ev.preventDefault();
        if (!champ.value.trim()) return suivant(t)?.champ?.focus();
        if (ecartTrou(champ.value, t.attendu) !== Infinity) reussir(t);
        else {
          rater(t, champ.value.trim());
          champ.select();
        }
      });
    }

    // --- Mode choix ------------------------------------------------------------------
    function activer(t: Trou) {
      if (!actif || t.trouve) return;
      caseActive?.el.classList.remove("active");
      caseActive = t;
      t.el.classList.add("active");
    }
    function choisirMot(mot: string, bouton: HTMLButtonElement) {
      if (!actif || !caseActive) return;
      const t = caseActive;
      if (ecartTrou(mot, t.attendu) === 0) {
        bouton.remove(); // le mot est utilisé
        caseActive = null;
        reussir(t);
      } else {
        rater(t, mot);
        secouer(bouton);
      }
    }

    return {
      total: enJeu.length,
      demarrer() {
        actif = true;
        if (modeChoix) {
          banque.querySelectorAll("button").forEach((b) => (b.disabled = false));
          if (enJeu[0]) activer(enJeu[0]);
        } else {
          enJeu.forEach((t) => (t.champ!.disabled = false));
          enJeu[0]?.champ?.focus();
        }
      },
      arreter() {
        actif = false;
        banque.querySelectorAll("button").forEach((b) => { b.disabled = true; b.classList.remove("faux"); });
        for (const t of enJeu.filter((x) => !x.trouve)) {
          t.el.classList.remove("active", "faux", "trou-choix");
          t.el.classList.add("manquee");
          t.el.replaceChildren(t.attendu);
        }
        return {
          score: points,
          total: enJeu.length,
          lignes: enJeu.map((t) => ({
            cle: t.cle,
            attendu: `…${t.avant} [${t.attendu}]`,
            donne: t.essaiFaux,
            ok: t.trouve && !t.ratee,
          })),
        };
      },
    };
  },
};
