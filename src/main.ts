// Point d'entrée : choisit la page à afficher selon l'adresse après « # ».
//   #/                        accueil
//   #/s/<matière>/<séance>    liste des jeux d'une séance
//   #/j/<matière>/<séance>/<jeu>   un jeu
//   #/complet/<matière>/<séance>   séance complète
import "./style.css";
import { h } from "./commun/dom";
import { choisirLangue, t } from "./commun/langue";
import { chargerSeance } from "./donnees";
import { pageAccueil } from "./pages/accueil";
import { pageJeu } from "./pages/partie";
import { pageSeance, pageSeanceComplete } from "./pages/seance";

const app = document.getElementById("app")!;

async function afficher() {
  const [page, m, s, jeu] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  try {
    // La langue de l'interface suit celle de la séance (l'accueil reste en français).
    const seance = m && s && ["s", "j", "complet"].includes(page) ? await chargerSeance(m, s) : null;
    choisirLangue(seance?.legende?.langue);
    if (seance && page === "s") pageSeance(app, seance);
    else if (seance && page === "j" && jeu) pageJeu(app, seance, jeu);
    else if (seance && page === "complet") pageSeanceComplete(app, seance);
    else await pageAccueil(app);
  } catch (e) {
    app.replaceChildren(h("p", { class: "erreur" }, String(e)), h("a", { href: "#/" }, t("Retour à l'accueil")));
  }
  window.scrollTo({ top: 0 });
}

window.addEventListener("hashchange", afficher);
afficher();
