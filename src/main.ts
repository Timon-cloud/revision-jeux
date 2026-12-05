// Point d'entrée : choisit la page à afficher selon l'adresse après « # ».
//   #/                        accueil
//   #/s/<matière>/<séance>    liste des jeux d'une séance
//   #/j/<matière>/<séance>/<jeu>   un jeu
//   #/complet/<matière>/<séance>   séance complète
import "./style.css";
import { h } from "./commun/dom";
import { chargerSeance } from "./donnees";
import { pageAccueil } from "./pages/accueil";
import { pageJeu } from "./pages/partie";
import { pageSeance, pageSeanceComplete } from "./pages/seance";

const app = document.getElementById("app")!;

async function afficher() {
  const [page, m, s, jeu] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  try {
    if (page === "s" && m && s) pageSeance(app, await chargerSeance(m, s));
    else if (page === "j" && m && s && jeu) pageJeu(app, await chargerSeance(m, s), jeu);
    else if (page === "complet" && m && s) pageSeanceComplete(app, await chargerSeance(m, s));
    else await pageAccueil(app);
  } catch (e) {
    app.replaceChildren(h("p", { class: "erreur" }, String(e)), h("a", { href: "#/" }, "Retour à l'accueil"));
  }
  window.scrollTo({ top: 0 });
}

window.addEventListener("hashchange", afficher);
afficher();
