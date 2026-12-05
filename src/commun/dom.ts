// Petit outil pour créer des éléments HTML sans bibliothèque.
//   h("button", { class: "btn", onclick: () => … }, "Texte")

type Enfant = Node | string | number | null | undefined | false;
type Attributs = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(
  balise: K, attributs: Attributs = {}, ...enfants: (Enfant | Enfant[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(balise);
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (valeur === undefined || valeur === null || valeur === false) continue;
    if (cle.startsWith("on") && typeof valeur === "function") {
      el.addEventListener(cle.slice(2), valeur as EventListener);
    } else if (cle === "class") {
      el.className = String(valeur);
    } else if (valeur === true) {
      el.setAttribute(cle, "");
    } else {
      el.setAttribute(cle, String(valeur));
    }
  }
  for (const e of enfants.flat()) {
    if (e === null || e === undefined || e === false) continue;
    el.append(e instanceof Node ? e : String(e));
  }
  return el;
}

/** 83 500 ms -> « 1:23 » */
export function formatTemps(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function melanger<T>(liste: T[]): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
