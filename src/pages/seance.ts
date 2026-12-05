// Page d'une séance : liste des jeux filtrable par type, et « Séance complète ».
import { formatTemps, h } from "../commun/dom";
import { jouable, NOMS_TYPES } from "../jeux";
import { stats } from "../stockage";
import type { Resultat, Seance } from "../types";
import { badgeHorsCours, lancerPartie } from "./partie";

let filtreType: string | null = null; // gardé tant que l'onglet reste ouvert

export function pageSeance(app: HTMLElement, seance: Seance) {
  const jouables = seance.jeux.filter(jouable);
  const liste = h("ul", { class: "liste-jeux" });
  const filtres = h("div", { class: "filtres", role: "group", "aria-label": "Filtrer par type" });

  const types = [...new Set(seance.jeux.map((j) => j.type))];
  const dessinerFiltres = () => {
    filtres.replaceChildren(
      ...[null, ...types].map((t) => {
        const n = t ? seance.jeux.filter((j) => j.type === t).length : seance.jeux.length;
        return h("button", {
          class: `puce-filtre${filtreType === t ? " active" : ""}`,
          "aria-pressed": String(filtreType === t),
          onclick: () => { filtreType = t; dessinerFiltres(); dessinerListe(); },
        }, `${t ? NOMS_TYPES[t] ?? t : "Tous"} (${n})`);
      }),
    );
  };

  const dessinerListe = () => {
    liste.replaceChildren(
      ...seance.jeux.filter((j) => !filtreType || j.type === filtreType).map((j) => {
        const s = stats(j.id);
        const ok = jouable(j);
        const contenu = [
          h("span", { class: "jeu-type" }, NOMS_TYPES[j.type] ?? j.type),
          h("span", { class: "jeu-titre" }, j.titre ?? j.id, " ", badgeHorsCours(j)),
          h("span", { class: "jeu-stats" },
            !ok ? "bientôt" : s ? `${Math.round(s.meilleurScore * 100)} %${s.meilleurTemps !== null ? ` · ${formatTemps(s.meilleurTemps)}` : ""}` : ""),
        ];
        return h("li", {}, ok
          ? h("a", { class: "jeu", href: `#/j/${seance.matiere_id}/${seance.seance}/${j.id}` }, contenu)
          : h("div", { class: "jeu indisponible" }, contenu));
      }),
    );
  };

  dessinerFiltres();
  dessinerListe();
  app.replaceChildren(
    h("p", { class: "fil" }, h("a", { href: "#/" }, "Accueil"), ` › ${seance.matiere}`),
    h("h1", {}, seance.titre_seance ?? seance.seance),
    ...(seance.titre_cours ? [h("p", { class: "discret" }, seance.titre_cours)] : []),
    h("div", { class: "actions" },
      jouables.length
        ? h("a", { class: "btn btn-principal", href: `#/complet/${seance.matiere_id}/${seance.seance}` },
            `Séance complète (${jouables.length} jeux)`)
        : null),
    filtres,
    liste,
  );
}

/** Mode « Séance complète » : enchaîne tous les jeux jouables, puis un bilan. */
export function pageSeanceComplete(app: HTMLElement, seance: Seance) {
  const jeux = seance.jeux.filter(jouable);
  const resultats: Resultat[] = [];
  const conteneur = h("div", { class: "partie" });
  app.replaceChildren(conteneur);

  const jouer = (i: number) => {
    if (i >= jeux.length) return bilan();
    window.scrollTo({ top: 0 });
    lancerPartie(conteneur, seance, jeux[i], {
      cles: null,
      enchainement: {
        position: `Jeu ${i + 1} / ${jeux.length}`,
        suivant(r) { resultats[i] = r; jouer(i + 1); },
      },
    });
  };

  const bilan = () => {
    const score = resultats.reduce((a, r) => a + r.score, 0);
    const total = resultats.reduce((a, r) => a + r.total, 0);
    window.scrollTo({ top: 0 });
    conteneur.replaceChildren(
      h("p", { class: "fil" }, h("a", { href: `#/s/${seance.matiere_id}/${seance.seance}` }, `${seance.matiere} › ${seance.seance}`)),
      h("h1", {}, "Bilan de la séance"),
      h("p", { class: "fin-score" }, h("strong", {}, `${score} / ${total}`), ` (${total ? Math.round((score / total) * 100) : 0} %)`),
      h("ul", { class: "liste-jeux" }, jeux.map((j, i) => {
        const r = resultats[i];
        return h("li", {}, h("a", { class: "jeu", href: `#/j/${seance.matiere_id}/${seance.seance}/${j.id}` },
          h("span", { class: "jeu-type" }, NOMS_TYPES[j.type] ?? j.type),
          h("span", { class: "jeu-titre" }, j.titre ?? j.id),
          h("span", { class: `jeu-stats${r && r.score < r.total ? " rate" : ""}` }, r ? `${r.score} / ${r.total}` : "")));
      })),
      h("div", { class: "actions" },
        h("a", { class: "btn btn-principal", href: `#/s/${seance.matiere_id}/${seance.seance}` }, "Retour à la séance")),
    );
  };

  jouer(0);
}
