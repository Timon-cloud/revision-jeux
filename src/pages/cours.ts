// Affichage d'une partie du cours (« Revoir le cours »).
import { h } from "../commun/dom";
import { t } from "../commun/langue";
import { urlImage } from "../donnees";
import type { Seance } from "../types";

export function rendreSection(seance: Seance, sectionId: string | null): HTMLElement {
  const section = seance.sections.find((s) => s.id === sectionId);
  if (!section) return h("div", { class: "cours" }, h("p", {}, t("Partie du cours introuvable.")));

  const corps = h("div", { class: "cours-corps" });
  let liste: HTMLElement | null = null; // regroupe les puces / numéros qui se suivent
  for (const bloc of section.contenu) {
    const estListe = bloc.type === "puce" || bloc.type === "numero";
    if (!estListe) liste = null;
    switch (bloc.type) {
      case "puce":
      case "numero": {
        const balise = bloc.type === "puce" ? "ul" : "ol";
        if (!liste || liste.tagName.toLowerCase() !== balise) {
          liste = h(balise, {});
          corps.append(liste);
        }
        liste.append(h("li", { class: bloc.type === "puce" && bloc.niveau === 2 ? "niveau2" : "" }, bloc.texte));
        break;
      }
      case "paragraphe":
        corps.append(h("p", {}, bloc.texte));
        break;
      case "citation":
        corps.append(h("blockquote", {}, bloc.texte));
        break;
      case "legende":
        corps.append(h("p", { class: "legende-image" }, bloc.texte));
        break;
      case "image":
        corps.append(h("img", { src: urlImage(seance, bloc.fichier), alt: "", loading: "lazy" }));
        break;
      case "tableau":
        corps.append(h("div", { class: "tableau-defile" }, h("table", {},
          bloc.lignes.map((ligne, i) => h("tr", {}, ligne.map((c) => h(i === 0 ? "th" : "td", {}, c)))))));
        break;
    }
  }
  if (!section.contenu.length) corps.append(h("p", { class: "discret" }, t("Cette partie n'a pas de texte de cours.")));

  return h("div", { class: "cours" },
    h("p", { class: "cours-chemin" }, section.chemin.join(" › ")),
    corps,
  );
}
