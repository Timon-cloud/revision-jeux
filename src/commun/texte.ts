// Correction tolérante des réponses tapées au clavier.

// Articles ignorés en tête de réponse (français et anglais).
const ARTICLES = /^(le|la|les|l|un|une|des|du|de|d|the|a|an)\s+/;

/** Forme simplifiée : minuscules, sans accents, sans ponctuation, sans article en tête. */
export function normaliser(texte: string): string {
  let t = texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // enlève les accents
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, " ") // ponctuation, apostrophes, tirets -> espace
    .trim();
  t = t.replace(ARTICLES, "");
  return t;
}

/** Nombre minimal de lettres à ajouter, enlever ou changer pour passer de a à b. */
export function distance(a: string, b: string): number {
  if (a === b) return 0;
  let precedente = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const courante = [i];
    for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      courante[j] = Math.min(precedente[j] + 1, courante[j - 1] + 1, precedente[j - 1] + cout);
    }
    precedente = courante;
  }
  return precedente[b.length];
}

/** Nombre de fautes tolérées selon la longueur de la réponse attendue. */
export function fautesTolerees(longueur: number): number {
  if (longueur <= 4) return 0;
  if (longueur <= 8) return 1;
  if (longueur <= 20) return 2;
  return 3;
}

export interface ReponseAttendue {
  reponse: string;
  variantes: string[];
}

/** Toutes les formes acceptées : réponse, réponse sans parenthèses, variantes. */
export function candidats(r: ReponseAttendue): string[] {
  const formes = [r.reponse, r.reponse.replace(/\([^)]*\)/g, ""), ...r.variantes];
  return [...new Set(formes.map(normaliser).filter(Boolean))];
}

/** Écart entre la saisie et la forme acceptée la plus proche (Infinity si trop loin). */
export function ecart(saisie: string, r: ReponseAttendue): number {
  const s = normaliser(saisie);
  if (!s) return Infinity;
  let meilleur = Infinity;
  for (const c of candidats(r)) {
    const d = distance(s, c);
    if (d <= fautesTolerees(c.length) && d < meilleur) meilleur = d;
  }
  return meilleur;
}

export const correspond = (saisie: string, r: ReponseAttendue) => ecart(saisie, r) !== Infinity;

/**
 * Comparaison pour un trou : comme `ecart`, mais un trou fait uniquement de
 * symboles (« < », « > ») est comparé tel quel, puisque la normalisation l'effacerait.
 * Renvoie le nombre de fautes (Infinity si refusé).
 */
export function ecartTrou(saisie: string, attendu: string): number {
  if (!normaliser(attendu)) return saisie.replace(/\s+/g, "") === attendu.replace(/\s+/g, "") ? 0 : Infinity;
  return ecart(saisie, { reponse: attendu, variantes: [] });
}
