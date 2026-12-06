// Le cadre commun à tous les jeux : titre, chrono, score, « J'abandonne »,
// écran de fin, sauvegarde, « Rejouer seulement mes erreurs », « Revoir le cours ».

import { formatTemps, h } from "../commun/dom";
import { t } from "../commun/langue";
import { MOTEURS, nomType } from "../jeux";
import { enregistrer, stats } from "../stockage";
import type { Jeu, Resultat, Seance } from "../types";
import { rendreSection } from "./cours";

export interface Enchainement {
  position: string; // « Jeu 3 / 12 »
  suivant(resultat: Resultat): void;
}

export interface OptionsPartie {
  cles: string[] | null; // éléments à rejouer (null = tout le jeu)
  enchainement?: Enchainement;
}

export function badgeHorsCours(jeu: Pick<Jeu, "hors_cours" | "origine">): HTMLElement | null {
  return jeu.hors_cours
    ? h("span", { class: "badge hors-cours", title: t("Origine : {o}", { o: jeu.origine ?? "" }) }, t("hors cours"))
    : null;
}

export function lancerPartie(conteneur: HTMLElement, seance: Seance, jeu: Jeu, options: OptionsPartie): void {
  const moteur = MOTEURS[jeu.type];
  conteneur.replaceChildren();
  const relancer = (cles: string[] | null) => lancerPartie(conteneur, seance, jeu, { ...options, cles });

  // --- En-tête --------------------------------------------------------------
  const scoreEl = h("span", { class: "score" });
  const chronoEl = h("span", { class: "chrono" });
  const abandon = h("button", { class: "btn btn-discret", hidden: true }, t("J'abandonne"));
  const enTete = h("div", { class: "partie-tete" },
    h("p", { class: "fil" },
      h("a", { href: `#/s/${seance.matiere_id}/${seance.seance}` }, `${seance.matiere} › ${seance.seance}`),
      options.enchainement ? h("span", { class: "position" }, ` · ${options.enchainement.position}`) : null),
    h("h1", {}, jeu.titre ?? jeu.id, " ", badgeHorsCours(jeu)),
    h("p", { class: "consigne" }, jeu.consigne ?? t(moteur.consigneParDefaut),
      options.cles ? h("strong", {}, t(" — uniquement tes erreurs")) : null),
    jeu.rappel ? h("p", { class: "rappel" }, h("strong", {}, t("Rappel : ")), jeu.rappel) : null,
    h("div", { class: "barre-partie" }, scoreEl, chronoEl, abandon),
  );

  const zoneJeu = h("div", { class: "zone-jeu" });
  const zoneFin = h("div", { class: "zone-fin" });
  conteneur.append(enTete, zoneJeu, zoneFin);

  // --- Le jeu -------------------------------------------------------------
  let points = 0;
  let termine = false;
  // Réglage éventuel (mémorisé d'une partie à l'autre pour ce type de jeu).
  const cleReglage = `revision-jeux:reglage:${jeu.type}`;
  let reglage = moteur.reglage
    ? (localStorage.getItem(cleReglage) ?? moteur.reglage.options[0].valeur)
    : undefined;
  const monter = () => {
    zoneJeu.replaceChildren();
    points = 0;
    return moteur.monter(zoneJeu, jeu, {
      score(p) { points = p; afficherScore(); },
      fini() { finir("gagne"); },
      seance,
    }, options.cles, reglage);
  };
  let partie = monter();
  const afficherScore = () => { scoreEl.textContent = `${points} / ${partie.total}`; };
  afficherScore();

  // --- Chrono ---------------------------------------------------------------
  const duree = moteur.chrono?.(jeu, options.cles) ?? null; // secondes, ou null
  let debut = 0;
  let minuteur = 0;
  const tempsEcoule = () => (debut ? Date.now() - debut : 0);
  const afficherChrono = () => {
    chronoEl.textContent = duree ? formatTemps(duree * 1000 - tempsEcoule()) : formatTemps(tempsEcoule());
    chronoEl.classList.toggle("urgent", !!duree && duree * 1000 - tempsEcoule() < 10_000);
  };
  afficherChrono();

  // --- Écran « Commencer » -----------------------------------------------
  const s = stats(jeu.id);
  const commencer = h("button", { class: "btn btn-principal" }, t("Commencer"));
  const choixReglage = moteur.reglage
    ? h("fieldset", { class: "reglage" }, h("legend", {}, t(moteur.reglage.libelle)),
        moteur.reglage.options.map((o) => {
          const radio = h("input", { type: "radio", name: `reglage-${jeu.id}`, value: o.valeur, checked: o.valeur === reglage });
          radio.addEventListener("change", () => {
            reglage = o.valeur;
            localStorage.setItem(cleReglage, o.valeur);
            partie = monter();
            afficherScore();
          });
          return h("label", {}, radio, " ", t(o.libelle));
        }))
    : null;
  const intro = h("div", { class: "intro" },
    choixReglage,
    commencer,
    s ? h("p", { class: "discret" }, t("Meilleur score : {p} %", { p: Math.round(s.meilleurScore * 100) }),
      s.meilleurTemps !== null ? t(" en {t}", { t: formatTemps(s.meilleurTemps) }) : "", t(" · {n} partie(s)", { n: s.parties })) : null,
  );
  zoneJeu.classList.add("en-attente");
  zoneJeu.before(intro);
  commencer.addEventListener("click", () => {
    intro.remove();
    zoneJeu.classList.remove("en-attente");
    abandon.hidden = false;
    debut = Date.now();
    minuteur = window.setInterval(() => {
      afficherChrono();
      if (duree && tempsEcoule() >= duree * 1000) finir("temps");
    }, 200);
    partie.demarrer?.();
  });
  abandon.addEventListener("click", () => finir("abandon"));

  // Arrête le chrono si on quitte la page en cours de partie.
  const surQuitter = () => { window.clearInterval(minuteur); window.removeEventListener("hashchange", surQuitter); };
  window.addEventListener("hashchange", surQuitter);

  // --- Fin de partie --------------------------------------------------------
  function finir(raison: "gagne" | "temps" | "abandon") {
    if (termine) return;
    termine = true;
    window.clearInterval(minuteur);
    const temps = duree ? Math.min(tempsEcoule(), duree * 1000) : tempsEcoule();
    afficherChrono();
    abandon.hidden = true;
    const resultat = partie.arreter();
    points = resultat.score;
    afficherScore();
    const erreurs = resultat.lignes.filter((l) => !l.ok);
    const record = enregistrer(jeu.id, resultat.score, resultat.total, temps,
      erreurs.map((e) => e.cle), options.cles === null);
    zoneFin.replaceChildren(ecranFin(raison, resultat, temps, record));
    zoneFin.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function ecranFin(raison: string, r: Resultat, temps: number, record: boolean): HTMLElement {
    const erreurs = r.lignes.filter((l) => !l.ok);
    const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
    const titres: Record<string, string> = {
      gagne: t("Bravo, tout est juste !"), temps: t("Temps écoulé"), abandon: t("Partie abandonnée"),
    };
    const coursEl = h("div", { class: "cours-depliable", hidden: true }, rendreSection(seance, jeu.section));
    const boutonCours = h("button", { class: "btn" }, t("Revoir le cours"));
    boutonCours.addEventListener("click", () => {
      coursEl.hidden = !coursEl.hidden;
      boutonCours.textContent = t(coursEl.hidden ? "Revoir le cours" : "Masquer le cours");
    });

    // CALCUL pose déjà la question de suite pendant la partie : inutile de la répéter.
    const pourAllerPlusLoin = [jeu.bonus, ...(jeu.type === "CALCUL" ? [] : (jeu.question_suite ?? "").split("\n"))]
      .filter(Boolean) as string[];

    return h("section", { class: "fin" },
      h("h2", {}, raison === "gagne" && erreurs.length ? t("Terminé") : titres[raison]),
      h("p", { class: "fin-score" }, h("strong", {}, `${r.score} / ${r.total}`),  ` (${pct} %)`, t(" en {t}", { t: formatTemps(temps) }),
        record ? h("span", { class: "badge record" }, t("Nouveau record !")) : null),
      erreurs.length
        ? h("div", { class: "erreurs" }, h("h3", {}, t("À revoir ({n})", { n: erreurs.length })),
            h("ul", {}, erreurs.map((e) => h("li", {}, e.donne ? [h("s", {}, e.donne), " → "] : null, h("strong", {}, e.attendu)))))
        : null,
      pourAllerPlusLoin.length
        ? h("div", { class: "plus-loin" }, h("h3", {}, t("Pour aller plus loin")),
            pourAllerPlusLoin.map((t) => h("p", {}, t)))
        : null,
      h("div", { class: "actions" },
        options.enchainement
          ? h("button", { class: "btn btn-principal", onclick: () => options.enchainement!.suivant(r) }, t("Jeu suivant →"))
          : null,
        erreurs.length
          ? h("button", { class: "btn", onclick: () => relancer(erreurs.map((e) => e.cle)) },
              t("Rejouer seulement mes erreurs ({n})", { n: erreurs.length }))
          : null,
        h("button", { class: options.enchainement ? "btn" : "btn btn-principal", onclick: () => relancer(null) }, t("Rejouer")),
        boutonCours,
        options.enchainement ? null : h("a", { class: "btn", href: `#/s/${seance.matiere_id}/${seance.seance}` }, t("Retour à la séance")),
      ),
      coursEl,
    );
  }
}

/** Page d'un jeu seul. */
export function pageJeu(app: HTMLElement, seance: Seance, idJeu: string) {
  const jeu = seance.jeux.find((j) => j.id === idJeu);
  if (!jeu) {
    app.replaceChildren(h("p", {}, t("Jeu introuvable : {id}", { id: idJeu })));
    return;
  }
  if (!(jeu.type in MOTEURS)) {
    app.replaceChildren(h("p", {}, t("Le type {t} n'est pas encore jouable.", { t: nomType(jeu.type) })));
    return;
  }
  const conteneur = h("div", { class: "partie" });
  app.replaceChildren(conteneur);
  lancerPartie(conteneur, seance, jeu, { cles: null });
}
