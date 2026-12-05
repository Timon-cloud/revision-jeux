// Chargement des fichiers JSON (avec un petit cache pour ne pas les relire).
import type { Index, Seance } from "./types";

const cache = new Map<string, Promise<unknown>>();

function charger<T>(chemin: string): Promise<T> {
  if (!cache.has(chemin)) {
    cache.set(
      chemin,
      fetch(chemin).then((r) => {
        if (!r.ok) throw new Error(`Impossible de charger ${chemin} (${r.status})`);
        return r.json();
      }),
    );
  }
  return cache.get(chemin) as Promise<T>;
}

export const chargerIndex = () => charger<Index>("data/index.json");

export async function chargerSeance(matiereId: string, seanceId: string): Promise<Seance> {
  const index = await chargerIndex();
  const resume = index.matieres.find((m) => m.id === matiereId)?.seances.find((s) => s.id === seanceId);
  if (!resume) throw new Error(`Séance introuvable : ${matiereId} / ${seanceId}`);
  return charger<Seance>(resume.chemin);
}

/** Adresse d'une image de la séance. */
export const urlImage = (s: Seance, fichier: string) => `data/${s.matiere_id}/${s.seance}/images/${fichier}`;
