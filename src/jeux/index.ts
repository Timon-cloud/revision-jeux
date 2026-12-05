// La liste des types de jeux déjà jouables. On en ajoute un à chaque étape.
import { t } from "../commun/langue";
import type { Jeu } from "../types";
import { analyse } from "./analyse";
import { calcul } from "./calcul";
import { carte } from "./carte";
import { cas } from "./cas";
import { citer } from "./citer";
import { classer } from "./classer";
import { erreur } from "./erreur";
import { graphique } from "./graphique";
import type { Moteur } from "./moteur";
import { relier } from "./relier";
import { schema } from "./schema";
import { trier } from "./trier";
import { trous } from "./trous";

export const MOTEURS: Record<string, Moteur<any>> = {
  CITER: citer,
  RELIER: relier,
  TRIER: trier,
  TROUS: trous,
  CLASSER: classer,
  CAS: cas,
  ANALYSE: analyse,
  ERREUR: erreur,
  CALCUL: calcul,
  GRAPHIQUE: graphique,
  CARTE: carte,
  SCHEMA: schema,
};

export const NOMS_TYPES: Record<string, string> = {
  CITER: "Citer", TROUS: "Texte à trous", RELIER: "Relier", TRIER: "Trier", CLASSER: "Classer",
  CAS: "Cas pratique", ANALYSE: "Analyse", CALCUL: "Calcul", ERREUR: "Trouver l'erreur",
  CARTE: "Carte", SCHEMA: "Schéma", GRAPHIQUE: "Graphique",
};

/** Nom du type de jeu, dans la langue de la séance. */
export const nomType = (type: string) => (NOMS_TYPES[type] ? t(NOMS_TYPES[type]) : type);

export const jouable = (jeu: Pick<Jeu, "type" | "valide">) => jeu.valide && jeu.type in MOTEURS;
