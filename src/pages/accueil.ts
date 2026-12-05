// Page d'accueil : matières → séances.
import { h } from "../commun/dom";
import { chargerIndex } from "../donnees";
import { jouable } from "../jeux";

export async function pageAccueil(app: HTMLElement) {
  const index = await chargerIndex();
  app.replaceChildren(
    h("h1", {}, "Mes révisions"),
    ...index.matieres.map((m) =>
      h("section", { class: "matiere" },
        h("h2", {}, m.nom),
        h("div", { class: "cartes" },
          m.seances.map((s) => {
            const nbJouables = s.jeux.filter(jouable).length;
            return h("a", { class: "carte-seance", href: `#/s/${m.id}/${s.id}` },
              h("span", { class: "carte-num" }, s.id),
              h("span", { class: "carte-titre" }, s.titre ?? s.id),
              h("span", { class: "discret" }, `${s.jeux.length} jeux · ${nbJouables} jouables`));
          })),
      )),
  );
}
