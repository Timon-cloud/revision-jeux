// CARTE : placer des éléments sur une vraie carte (frontières Natural Earth, domaine public).
//
// Un élément à la fois (« Ryanair »), on touche le pays ou la ville :
//  - juste du premier coup : 1 point (vert) ;
//  - trouvé au 2e ou 3e essai, ou après l'indice : sans point (orange) ;
//  - 3 erreurs : la réponse s'affiche (rouge) et on passe à la suite.
// Niveau « pays » : un seul des pays listés suffit (Transavia : Pays-Bas ou France) ;
// chaque compagnie trouvée devient une pastille colorée selon son groupe.
// Niveau « ville » : des points sans nom ; il faut trouver tous les lieux listés ;
// « Londres–Barcelone » est une ligne : on touche ses deux extrémités.
// La zone affichée, l'encart et les villes viennent de cartes/<séance>.ts.

import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoContains, geoConicEqualArea, geoPath, type GeoProjection } from "d3-geo";
import { select } from "d3-selection";
import { zoom, type ZoomTransform } from "d3-zoom";
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import mondeUrl from "world-atlas/countries-50m.json?url";
import { t } from "../commun/langue";
import { h, melanger } from "../commun/dom";
import { normaliser } from "../commun/texte";
import type { JeuCarte } from "../types";
import { ALIAS_PAYS, NOMS_FR, nomFr } from "./carte/pays";
import type { Cadre, ReglageCarte, Ville } from "./carte/reglage";
import type { Moteur } from "./moteur";

const fichiers = import.meta.glob<{ default: Record<string, ReglageCarte> }>("../../cartes/*.ts", { eager: true });
// Les identifiants de jeux sont uniques : on réunit tous les fichiers.
const REGLAGES: Record<string, ReglageCarte> = Object.assign({}, ...Object.values(fichiers).map((m) => m.default));

type Pays = Feature<Geometry, { name: string }>;
let mondeCharge: Promise<Pays[]> | null = null;
const chargerMonde = () => (mondeCharge ??= fetch(mondeUrl).then((r) => r.json()).then((topo) =>
  (feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>).features));

const SVG = "http://www.w3.org/2000/svg";
const L = 1000; // largeur du dessin
const H = 900; // hauteur du dessin
const ENCART = { x: 8, y: H - 238, l: 300, h: 230 };
const ESSAIS = 3;
const COULEURS: Record<string, string> = { "low cost": "bleu", "historique": "rouge" };

function s<K extends keyof SVGElementTagNameMap>(balise: K, attributs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, balise);
  for (const [k, v] of Object.entries(attributs)) el.setAttribute(k, String(v));
  return el;
}

const coins = ([o, su, e, n]: Cadre) => ({
  type: "MultiPoint" as const,
  coordinates: [[o, su], [e, su], [e, n], [o, n], [(o + e) / 2, su], [(o + e) / 2, n], [o, (su + n) / 2], [e, (su + n) / 2]],
});

/** Point d'ancrage d'un pays : centre de son plus grand morceau (évite la Guyane pour la France). */
function ancrage(p: Pays): [number, number] | null {
  const g = p.geometry;
  let poly: Polygon | null = null;
  if (g.type === "Polygon") poly = g;
  else if (g.type === "MultiPolygon") {
    const morceaux = (g as MultiPolygon).coordinates.map((c) => ({ type: "Polygon" as const, coordinates: c }));
    poly = morceaux.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
  }
  if (!poly) return null;
  return geoCentroid(poly as never) as [number, number]; // centre sur la sphère (juste même pour la Russie)
}

const memeNom = (a: string, b: string) => normaliser(a) === normaliser(b);
const villeDe = (villes: Ville[], nom: string) =>
  villes.find((v) => [v.nom, v.nom.replace(/\s*\(.*\)$/, ""), ...(v.alias ?? [])].some((x) => memeNom(x, nom)));

interface Cible {
  cle: string;
  etape: Etape;
  lieu: string; // tel qu'écrit dans le .docx
  pays?: Set<string>; // niveau pays : noms anglais acceptés
  noms?: string[]; // niveau pays : les noms de pays tels qu'écrits dans le .docx
  villes?: Ville[]; // niveau ville : 1 ville, ou 2 pour une ligne
  touchees: Set<Ville>; // extrémités déjà touchées (ligne)
  etat: "juste" | "apres-erreur" | "manquee" | "deja-su" | null;
  essaiFaux?: string;
}

interface Etape {
  element: string;
  groupe: string | null;
  indice: string | null;
  indiceVu: boolean;
  info: string | null; // affichée quand le lieu est trouvé (réglage lieuEstElement)
  erreurs: number; // depuis le dernier lieu trouvé
  cibles: Cible[];
}

export const carte: Moteur<JeuCarte> = {
  consigneParDefaut: "Place chaque élément sur la carte.",

  monter(zone, jeu, ctx, cles) {
    const reglage = REGLAGES[jeu.id];
    if (!reglage) {
      zone.append(h("p", {}, `Réglage de carte introuvable pour ${jeu.id} dans cartes/${ctx.seance.seance}.ts.`));
      return { total: 0, arreter: () => ({ score: 0, total: 0, lignes: [] }) };
    }
    const parVille = jeu.niveau === "ville";
    // Un élément peut mêler pays et points (réglage `cibles`) : chaque lieu dit lui-même ce qu'il est.
    const estVille = (c: Cible) => !!c.villes;
    const villes = reglage.villes ?? [];
    let actif = false;
    let points = 0;
    let monde: Pays[] = [];

    // --- Les étapes et les lieux à trouver ------------------------------------
    const etapes: Etape[] = jeu.lieux.map((l, i) => {
      const e: Etape = {
        element: l.element, groupe: l.groupe, indice: l.indice, indiceVu: false, erreurs: 0, cibles: [],
        info: reglage.lieuEstElement ? l.reponse_texte : null,
      };
      const nouvelle = (cle: string, lieu: string, extra: Partial<Cible>): Cible =>
        ({ cle, etape: e, lieu, touchees: new Set(), etat: cles && !cles.includes(cle) ? "deja-su" : null, ...extra });
      const definies = reglage.cibles?.[l.element];
      if (definies) {
        e.cibles = definies.map((d, j) => {
          if ("ville" in d) {
            const v = villeDe(villes, d.ville);
            if (!v) throw new Error(`${jeu.id} : point « ${d.ville} » absent des villes du réglage`);
            return nouvelle(`${i}-${j}`, v.nom, { villes: [v] });
          }
          return nouvelle(`${i}-${j}`, d.nom ?? d.pays.map(nomFr).join(t(" ou ")), { pays: new Set(), noms: d.pays });
        });
      } else if (parVille && reglage.lieuEstElement) {
        const v = villeDe(villes, l.element);
        if (!v) throw new Error(`${jeu.id} : lieu « ${l.element} » absent de cartes/${ctx.seance.seance}.ts`);
        e.cibles = [nouvelle(String(i), v.nom, { villes: [v] })];
      } else if (parVille) {
        e.cibles = l.reponses.map((r, j) => {
          const bouts = r.split(/\s*[–—]\s*/);
          const vs = (bouts.length === 2 ? bouts : [r]).map((b) => villeDe(villes, b));
          if (vs.some((v) => !v)) throw new Error(`${jeu.id} : lieu « ${r} » absent de cartes/${ctx.seance.seance}.ts`);
          return nouvelle(`${i}-${j}`, r, { villes: vs as Ville[] });
        });
      } else {
        const noms = reglage.lieuEstElement ? [l.element] : l.reponses;
        e.cibles = [nouvelle(String(i), noms.join(t(" ou ")), { pays: new Set(), noms })];
      }
      return e;
    });
    const aJouables = etapes.filter((e) => e.cibles.some((c) => c.etat === null));
    const aJouer = reglage.ordre ? aJouables : melanger(aJouables);
    const cibles = aJouer.flatMap((e) => e.cibles.filter((c) => c.etat === null));
    let courante = 0;

    // --- Bandeau : l'élément à placer -------------------------------------------
    const nomEl = h("strong", { class: "carte-element" });
    const progression = h("span", { class: "discret" });
    const message = h("p", { class: "carte-message" });
    const boutonIndice = h("button", { class: "btn btn-discret", type: "button", hidden: true }, t("Indice"));
    const bandeau = h("div", { class: "carte-bandeau" },
      h("p", {}, t("À placer : "), nomEl, " ", progression), h("div", { class: "carte-actions" }, boutonIndice), message);
    boutonIndice.addEventListener("click", () => {
      const e = aJouer[courante];
      if (!actif || !e?.indice) return;
      e.indiceVu = true;
      boutonIndice.hidden = true;
      message.textContent = t("Indice : {i} (sans point)", { i: e.indice });
    });

    // --- La carte -----------------------------------------------------------------
    const svg = s("svg", { viewBox: `0 0 ${L} ${H}`, class: "carte-svg", role: "img", "aria-label": "Carte" });
    const fond = s("rect", { x: 0, y: 0, width: L, height: H, class: "carte-mer" });
    const principal = s("g");
    const calquePays = s("g");
    const calqueLignes = s("g");
    const calqueVilles = s("g");
    const calquePastilles = s("g");
    principal.append(calquePays, calqueLignes, calqueVilles, calquePastilles);
    svg.append(fond, principal);
    const chargement = h("p", { class: "discret" }, t("Chargement de la carte…"));
    zone.append(bandeau, chargement, h("div", { class: "carte-cadre" }, svg),
      h("p", { class: "discret legende-image" }, t("Zoom : deux doigts ou molette ; glisser pour déplacer.")));

    const projPrincipale = geoAzimuthalEqualArea()
      .rotate([-(reglage.vue[0] + reglage.vue[2]) / 2, -(reglage.vue[1] + reglage.vue[3]) / 2])
      .fitExtent([[8, 8], [L - 8, H - 8]], coins(reglage.vue) as never);
    let projEncart: GeoProjection | null = null;
    const encart = s("g", { class: "encart" });
    const calqueEncart = s("g");
    const pastillesEncart = s("g");
    let echelle = 1;

    const elementsPays = new Map<string, SVGPathElement[]>(); // nom anglais → tracés (carte + encart)
    const elementsVilles = new Map<Ville, SVGGElement>();

    function dessiner() {
      const chemin = geoPath(projPrincipale);
      for (const p of monde) {
        const d = chemin(p);
        if (!d) continue;
        const el = s("path", { d, class: "pays", "data-pays": p.properties.name });
        el.addEventListener("click", () => cliquerPays(p.properties.name));
        calquePays.append(el);
        elementsPays.set(p.properties.name, [...(elementsPays.get(p.properties.name) ?? []), el]);
      }
      if (reglage!.encart) {
        projEncart = geoConicEqualArea().parallels([29.5, 45.5]).rotate([-(reglage!.encart.vue[0] + reglage!.encart.vue[2]) / 2, 0])
          .fitExtent([[ENCART.x + 6, ENCART.y + 24], [ENCART.x + ENCART.l - 6, ENCART.y + ENCART.h - 6]], coins(reglage!.encart.vue) as never);
        const decoupe = s("clipPath", { id: `decoupe-${jeu.id}` });
        decoupe.append(s("rect", { x: ENCART.x, y: ENCART.y, width: ENCART.l, height: ENCART.h }));
        const titre = s("text", { x: ENCART.x + 8, y: ENCART.y + 17, class: "encart-titre" });
        titre.textContent = reglage!.encart.titre;
        calqueEncart.setAttribute("clip-path", `url(#decoupe-${jeu.id})`);
        const cheminEncart = geoPath(projEncart);
        for (const p of monde) {
          const d = cheminEncart(p);
          if (!d) continue;
          const el = s("path", { d, class: "pays", "data-pays": p.properties.name });
          el.addEventListener("click", () => cliquerPays(p.properties.name));
          calqueEncart.append(el);
          elementsPays.set(p.properties.name, [...(elementsPays.get(p.properties.name) ?? []), el]);
        }
        encart.append(decoupe, s("rect", { x: ENCART.x, y: ENCART.y, width: ENCART.l, height: ENCART.h, class: "encart-fond" }),
          calqueEncart, pastillesEncart, titre);
        svg.append(encart);
      }
      if (etapes.some((e) => e.cibles.some((c) => c.pays))) calquePays.classList.add("cliquable"), calqueEncart.classList.add("cliquable");
      for (const v of villes) {
        const [x, y] = projPrincipale([v.lon, v.lat])!;
        const g = s("g", { class: "ville", transform: `translate(${x},${y})`, "data-ville": v.nom });
        g.append(s("circle", { r: 16, class: "ville-zone" }), s("circle", { r: 6, class: "ville-point" }));
        g.addEventListener("click", () => cliquerVille(v));
        calqueVilles.append(g);
        elementsVilles.set(v, g);
      }
      // Lieux déjà sus (partie « erreurs seulement ») : affichés d'office.
      etapes.forEach((e) => e.cibles.filter((c) => c.etat === "deja-su").forEach((c) => marquer(c, "deja-su")));

      // Zoom (pas sur l'encart, qui reste fixe).
      const z = zoom<SVGSVGElement, unknown>().scaleExtent([1, 10]).translateExtent([[0, 0], [L, H]])
        .filter((ev: Event) => !(ev.target as Element).closest(".encart") && (!("button" in ev) || (ev as MouseEvent).button === 0))
        .on("zoom", (ev: { transform: ZoomTransform }) => {
          principal.setAttribute("transform", ev.transform.toString());
          echelle = ev.transform.k;
          calqueVilles.querySelectorAll<SVGGElement>(".ville").forEach((g) => {
            g.setAttribute("transform", g.getAttribute("transform")!.replace(/\s*scale\([^)]*\)/, "") + ` scale(${1 / echelle})`);
          });
          calquePastilles.querySelectorAll<SVGGElement>(".pastille").forEach((g) => {
            g.setAttribute("transform", g.getAttribute("transform")!.replace(/\s*scale\([^)]*\)/, "") + ` scale(${1 / echelle})`);
          });
        });
      select(svg).call(z);
    }

    // --- Marquage ------------------------------------------------------------------
    const nbPastilles = new Map<string, number>();
    function pastille(c: Cible) {
      // Le pays où poser la pastille : le premier pays accepté.
      const nom = [...c.pays!][0];
      const p = monde.find((x) => x.properties.name === nom);
      const centre = p && ancrage(p);
      if (!centre) return;
      let [x, y] = projPrincipale(centre)!;
      let calque = calquePastilles;
      const dansEncart = (px: number, py: number) => px >= ENCART.x && px <= ENCART.x + ENCART.l && py >= ENCART.y && py <= ENCART.y + ENCART.h;
      if ((x < 0 || x > L || y < 0 || y > H || dansEncart(x, y)) && projEncart) {
        [x, y] = projEncart(centre)!;
        calque = pastillesEncart;
      }
      const k = nbPastilles.get(nom) ?? 0;
      nbPastilles.set(nom, k + 1);
      const dy = k * 15; // plusieurs compagnies dans le même pays : pastilles l'une sous l'autre
      const couleur = COULEURS[c.etape.groupe ?? ""] ?? "gris";
      const g = s("g", { class: `pastille ${couleur} ${c.etat}`, transform: `translate(${x},${y})` + (calque === calquePastilles ? ` scale(${1 / echelle})` : "") });
      const t = s("text", { x: 9, y: dy + 4 });
      t.textContent = c.etape.cibles.length > 1 ? c.lieu : c.etape.element;
      g.append(s("circle", { cx: 0, cy: dy, r: 6 }), t);
      calque.append(g);
    }

    function marquer(c: Cible, etat: NonNullable<Cible["etat"]>) {
      c.etat = etat;
      if (estVille(c)) {
        for (const v of c.villes!) {
          const g = elementsVilles.get(v);
          if (!g) continue;
          g.classList.remove("juste", "apres-erreur", "manquee", "deja-su");
          g.classList.add(etat);
          if (!g.querySelector("text")) {
            const t = s("text", { x: 10, y: 5 });
            t.textContent = v.nom;
            g.append(t);
          }
        }
        if (c.villes!.length === 2) {
          const d = geoPath(projPrincipale)({ type: "LineString", coordinates: c.villes!.map((v) => [v.lon, v.lat]) });
          if (d) calqueLignes.append(s("path", { d, class: `ligne ${etat}` }));
        }
      } else {
        for (const nom of c.pays!) elementsPays.get(nom)?.forEach((el) => el.classList.add(etat === "manquee" ? "pays-manque" : "pays-trouve"));
        pastille(c);
      }
    }

    // --- Déroulement ------------------------------------------------------------------
    function afficherEtape() {
      const e = aJouer[courante];
      if (!e) return ctx.fini();
      const restantes = e.cibles.filter((c) => c.etat === null);
      const total = e.cibles.length;
      nomEl.textContent = e.element + (e.groupe ? ` (${e.groupe})` : "");
      progression.textContent = total > 1 ? t(total > 1 ? "— {a} / {n} trouvés" : "— {a} / {n} trouvé", { a: total - restantes.length, n: total }) : "";
      boutonIndice.hidden = !e.indice || e.indiceVu;
    }

    function trouver(c: Cible) {
      const e = c.etape;
      const ok = e.erreurs === 0 && !e.indiceVu;
      if (ok) points++;
      marquer(c, ok ? "juste" : "apres-erreur");
      e.erreurs = 0;
      ctx.score(points);
      if (e.cibles.every((x) => x.etat !== null)) suivante();
      else afficherEtape();
    }

    function suivante() {
      courante++;
      afficherEtape();
    }

    function rater(nom: string) {
      const e = aJouer[courante];
      e.erreurs++;
      const enCours = e.cibles.filter((c) => c.etat === null);
      enCours.forEach((c) => (c.essaiFaux ??= nom));
      if (e.erreurs >= ESSAIS) {
        message.textContent = t("Raté : {l}", { l: e.cibles.filter((c) => c.etat === null).map((c) => c.lieu).join(", ") });
        enCours.forEach((c) => marquer(c, "manquee"));
        e.erreurs = 0;
        suivante();
      } else {
        message.textContent = e.cibles.some((c) => c.etat === null && estVille(c)) ? t("Non (essai {e} / {n})", { e: e.erreurs, n: ESSAIS }) : t("{p} : non (essai {e} / {n})", { p: nom, e: e.erreurs, n: ESSAIS });
      }
    }

    function cliquerPays(nomAnglais: string) {
      const e = aJouer[courante];
      if (!actif || !e) return;
      const c = e.cibles.find((x) => x.etat === null && x.pays?.has(nomAnglais));
      if (c) {
        message.textContent = t("{p} : oui !", { p: nomFr(nomAnglais) }) + (c.etape.info ? ` — ${c.etape.info}` : "");
        trouver(c);
      } else if (e.cibles.some((x) => x.etat === null && x.pays) && !e.cibles.some((x) => x.pays?.has(nomAnglais))) {
        // Un pays déjà trouvé pour cet élément ne compte pas comme une erreur ;
        // et quand on cherche un point, toucher un pays ne compte pas non plus.
        rater(nomFr(nomAnglais));
        flash(elementsPays.get(nomAnglais) ?? []);
      }
    }

    function cliquerVille(v: Ville) {
      const e = aJouer[courante];
      if (!actif || !e) return;
      // On cherche un pays : le point touché vaut un toucher du pays où il se trouve.
      if (!e.cibles.some((x) => x.etat === null && estVille(x))) {
        const p = monde.find((x) => geoContains(x, [v.lon, v.lat]));
        if (p) cliquerPays(p.properties.name);
        return;
      }
      const g = elementsVilles.get(v)!;
      const c = e.cibles.find((x) => x.etat === null && x.villes!.includes(v) && !x.touchees.has(v));
      // Une ville déjà trouvée ne compte pas comme une erreur (mais elle peut resservir :
      // Londres est à la fois le hub de British Airways et un bout de la ligne Londres–Barcelone).
      if (!c && g.matches(".juste, .apres-erreur, .manquee, .deja-su, .touchee")) return;
      if (!c) {
        rater(v.nom);
        flash([g]);
        return;
      }
      c.touchees.add(v);
      if (c.touchees.size === c.villes!.length) {
        message.textContent = t("Oui !") + (c.etape.info ? ` — ${c.etape.info}` : "");
        trouver(c);
      } else {
        g.classList.add("touchee");
        message.textContent = t("Une extrémité de la ligne : touche l'autre.");
      }
    }

    function flash(els: Element[]) {
      els.forEach((el) => {
        el.classList.remove("flash-faux");
        void (el as HTMLElement).getBoundingClientRect();
        el.classList.add("flash-faux");
      });
    }

    // --- Chargement de la carte -------------------------------------------------------
    let demande = false;
    const pret = chargerMonde().then((m) => {
      monde = m;
      for (const e of etapes) for (const c of e.cibles) {
        if (c.pays) {
          for (const r of c.noms!) {
            const p = monde.find((x) => memeNom(nomFr(x.properties.name), r) || memeNom(x.properties.name, r)
              || memeNom(NOMS_FR[x.properties.name] ?? "", r) || memeNom(ALIAS_PAYS[x.properties.name] ?? "", r));
            if (!p) throw new Error(`${jeu.id} : pays « ${r} » introuvable sur la carte`);
            c.pays.add(p.properties.name);
          }
        }
      }
      chargement.remove();
      dessiner();
      if (demande) lancer();
    });
    pret.catch((err) => { chargement.textContent = t("Impossible d'afficher la carte : {m}", { m: err.message }); });
    function lancer() {
      actif = true;
      afficherEtape();
    }

    return {
      total: cibles.length,
      demarrer() {
        demande = true;
        if (monde.length) lancer();
      },
      arreter() {
        actif = false;
        bandeau.hidden = true;
        for (const c of cibles) if (c.etat === null && monde.length) marquer(c, "manquee");
        // À la fin, le nom de toutes les villes s'affiche.
        for (const [v, g] of elementsVilles) {
          if (!g.querySelector("text")) {
            const t = s("text", { x: 10, y: 5, class: "nom-leurre" });
            t.textContent = v.nom;
            g.append(t);
          }
        }
        return {
          score: points,
          total: cibles.length,
          lignes: cibles.map((c) => ({
            cle: c.cle,
            attendu: c.etape.info ? `${c.etape.element} (${c.etape.info})` : `${c.etape.element} → ${c.lieu}`,
            donne: c.etat === "juste" ? undefined : c.essaiFaux,
            ok: c.etat === "juste",
          })),
        };
      },
    };
  },
};
