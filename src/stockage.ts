// Sauvegarde des scores dans le navigateur (localStorage).
// Tout est rangé sous une seule clé, par identifiant de jeu (ex. « S1-02 »).

const CLE = "revision-jeux:v1";

export interface Stats {
  parties: number;
  meilleurScore: number; // proportion de 0 à 1
  meilleurTemps: number | null; // en ms, pour le meilleur score
  dernierScore: number;
  dernieresErreurs: string[]; // clés des éléments ratés à la dernière partie complète
}

type Tout = Record<string, Stats>;

function lire(): Tout {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? "{}");
  } catch {
    return {};
  }
}

export function stats(idJeu: string): Stats | null {
  return lire()[idJeu] ?? null;
}

/**
 * Enregistre une partie. Renvoie true si c'est un nouveau record.
 * Une partie « erreurs seulement » compte comme partie, mais pas pour les records.
 */
export function enregistrer(idJeu: string, score: number, total: number, tempsMs: number,
                            erreurs: string[], partieComplete: boolean): boolean {
  const tout = lire();
  const s: Stats = tout[idJeu] ?? { parties: 0, meilleurScore: 0, meilleurTemps: null, dernierScore: 0, dernieresErreurs: [] };
  s.parties += 1;
  let record = false;
  if (partieComplete) {
    const ratio = total ? score / total : 0;
    s.dernierScore = ratio;
    s.dernieresErreurs = erreurs;
    if (ratio > s.meilleurScore || (ratio === s.meilleurScore && ratio > 0 && (s.meilleurTemps === null || tempsMs < s.meilleurTemps))) {
      record = s.meilleurTemps !== null; // pas de « record » à la toute première partie
      s.meilleurScore = ratio;
      s.meilleurTemps = tempsMs;
    }
  }
  tout[idJeu] = s;
  localStorage.setItem(CLE, JSON.stringify(tout));
  return record;
}
