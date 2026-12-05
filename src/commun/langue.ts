// Langue de l'interface (boutons, consignes par défaut, messages).
// Le site est écrit en français ; une séance dont la légende du .docx dit
// « Langue des jeux : anglais » s'affiche en anglais.
// t("texte français") renvoie la traduction de la langue choisie, ou le texte
// tel quel. Les {accolades} sont remplacées par les valeurs données :
//   t("Jeu {i} / {n}", { i: 3, n: 12 })  →  « Game 3 / 12 » en anglais.

export type Langue = "fr" | "en";

let langue: Langue = "fr";

export function choisirLangue(l: string | null | undefined) {
  langue = l === "en" ? "en" : "fr";
  document.documentElement.lang = langue;
}

export const langueActuelle = () => langue;

const EN: Record<string, string> = {
  // Cadre et pages
  "Retour à l'accueil": "Back to home",
  "Accueil": "Home",
  "Filtrer par type": "Filter by type",
  "Tous": "All",
  "bientôt": "soon",
  "Séance complète ({n} jeux)": "Full session ({n} games)",
  "Jeu {i} / {n}": "Game {i} / {n}",
  "Bilan de la séance": "Session summary",
  "Retour à la séance": "Back to the session",
  "Partie du cours introuvable.": "Course section not found.",
  "Cette partie n'a pas de texte de cours.": "This section has no course text.",
  "hors cours": "not in course",
  "Origine : {o}": "Source: {o}",
  "J'abandonne": "I give up",
  " — uniquement tes erreurs": " — your mistakes only",
  "Commencer": "Start",
  "Meilleur score : {p} %": "Best score: {p}%",
  " en {t}": " in {t}",
  " · {n} partie(s)": " · {n} game(s) played",
  "Bravo, tout est juste !": "Well done, all correct!",
  "Temps écoulé": "Time's up",
  "Partie abandonnée": "Game abandoned",
  "Terminé": "Finished",
  "Revoir le cours": "Review the course",
  "Masquer le cours": "Hide the course",
  "Nouveau record !": "New record!",
  "À revoir ({n})": "To review ({n})",
  "Pour aller plus loin": "Going further",
  "Jeu suivant →": "Next game →",
  "Rejouer seulement mes erreurs ({n})": "Replay only my mistakes ({n})",
  "Rejouer": "Play again",
  "Jeu introuvable : {id}": "Game not found: {id}",
  "Le type {t} n'est pas encore jouable.": "The {t} game type is not playable yet.",
  "Rappel : ": "Reminder: ",
  // Types de jeux
  "Citer": "Name them all",
  "Texte à trous": "Fill in the blanks",
  "Relier": "Match",
  "Trier": "Sort",
  "Classer": "Rank",
  "Cas pratique": "Case study",
  "Analyse": "Analysis",
  "Calcul": "Calculation",
  "Trouver l'erreur": "Spot the mistake",
  "Carte": "Map",
  "Schéma": "Diagram",
  "Graphique": "Chart",
  // CITER
  "Cite toutes les réponses avant la fin du temps.": "Name all the answers before time runs out.",
  "Tape une réponse…": "Type an answer…",
  "Ta réponse": "Your answer",
  "Dans l'ordre ! ": "In order! ",
  "Une réponse exacte est validée toute seule ; une petite faute de frappe, avec Entrée.":
    "An exact answer is accepted automatically; for a small typo, press Enter.",
  "Bonne réponse, mais pas encore : respecte l'ordre.": "Right answer, but not yet: keep to the order.",
  "Pas dans la liste.": "Not in the list.",
  // RELIER
  "Clique sur un élément, puis sur son partenaire dans l'autre colonne.":
    "Click an item, then its partner in the other column.",
  // TRIER / ANALYSE
  "Range chaque carte dans la bonne catégorie.": "Put each card in the right category.",
  "Glisse une carte dans sa catégorie, ou touche la carte puis la catégorie.":
    "Drag a card into its category, or tap the card and then the category.",
  "Glisse une carte dans sa case, ou touche la carte puis la case.":
    "Drag a card into its box, or tap the card and then the box.",
  "Remets chaque étiquette dans sa case.": "Put each label in its box.",
  // TROUS
  "Complète le texte.": "Fill in the text.",
  "Mode de jeu": "Game mode",
  "Saisie libre": "Type the words",
  "Choix parmi des mots": "Pick from a word bank",
  "Trou {n}": "Blank {n}",
  "Touche une case, puis le mot qui va dedans.": "Tap a blank, then the word that goes in it.",
  // CLASSER
  "Remets la liste dans l'ordre, puis valide.": "Put the list in order, then submit.",
  "Monter {e}": "Move up {e}",
  "Descendre {e}": "Move down {e}",
  "Valider": "Submit",
  "Critère : ": "Criterion: ",
  "Fais glisser les lignes, ou utilise les flèches. Les ex aequo sont acceptés dans les deux ordres.":
    "Drag the rows, or use the arrows. Ties are accepted in either order.",
  "{a} à {b} (ex aequo)": "{a} to {b} (tie)",
  " → place {p}": " → position {p}",
  "{e} ({v}) : place {p}": "{e} ({v}): position {p}",
  "placé en {p}": "placed {p}",
  "Ordre attendu": "Expected order",
  // CAS
  "Lis le cas, puis choisis la bonne réponse.": "Read the case, then choose the right answer.",
  "Explication": "Explanation",
  // ERREUR
  "Clique sur les passages faux, puis valide.": "Click the wrong passages, then submit.",
  "{n} erreur à trouver. Clique sur les mots faux (un mot suffit par erreur) ; un clic sur un mot juste coûte un point.":
    "{n} mistake to find. Click the wrong words (one word per mistake is enough); clicking a correct word costs a point.",
  "{n} erreurs à trouver. Clique sur les mots faux (un mot suffit par erreur) ; un clic sur un mot juste coûte un point.":
    "{n} mistakes to find. Click the wrong words (one word per mistake is enough); clicking a correct word costs a point.",
  " (passage introuvable dans le texte)": " (passage not found in the text)",
  "« {f} » n'était pas faux (−1 point)": "“{f}” was not wrong (−1 point)",
  // CALCUL
  "Calcule, puis tape ta réponse et appuie sur Entrée.": "Work it out, type your answer and press Enter.",
  "Réponse : ": "Answer: ",
  "Écris un nombre (ex. 0,04 ou 15 000).": "Type a number (e.g. 0.04 or 15,000).",
  "Tirage {i} / {n}": "Round {i} / {n}",
  "Pour finir": "To finish",
  "Formule : ": "Formula: ",
  // GRAPHIQUE
  "Observe le graphique, puis réponds aux questions.": "Look at the chart, then answer the questions.",
  "Voir la réponse": "Show the answer",
  "J'avais juste": "I was right",
  "J'avais faux": "I was wrong",
  "Agrandir": "Enlarge",
  "Touche le graphique pour l'agrandir.": "Tap the chart to enlarge it.",
  // CARTE
  "Place chaque élément sur la carte.": "Place each item on the map.",
  "Indice": "Hint",
  "À placer : ": "To place: ",
  "Indice : {i} (sans point)": "Hint: {i} (no point)",
  "Chargement de la carte…": "Loading the map…",
  "Zoom : deux doigts ou molette ; glisser pour déplacer.": "Zoom: pinch or mouse wheel; drag to move.",
  "— {a} / {n} trouvé": "— {a} / {n} found",
  "— {a} / {n} trouvés": "— {a} / {n} found",
  "Raté : {l}": "Missed: {l}",
  "Non (essai {e} / {n})": "No (try {e} / {n})",
  "{p} : non (essai {e} / {n})": "{p}: no (try {e} / {n})",
  "{p} : oui !": "{p}: yes!",
  "Oui !": "Yes!",
  "Une extrémité de la ligne : touche l'autre.": "One end of the route: now tap the other.",
  "Impossible d'afficher la carte : {m}": "Cannot display the map: {m}",
  " ou ": " or ",
  // SCHEMA
  "Place chaque étiquette à sa place sur le schéma.": "Put each label in its place on the diagram.",
  "Glisse une étiquette sur sa case, ou touche l'étiquette puis la case.":
    "Drag a label onto its box, or tap the label and then the box.",
  "Le schéma du cours": "The diagram from the course",
};

export function t(texte: string, valeurs: Record<string, string | number> = {}): string {
  const modele = langue === "en" ? (EN[texte] ?? texte) : texte;
  return modele.replace(/\{(\w+)\}/g, (tout, cle: string) => (cle in valeurs ? String(valeurs[cle]) : tout));
}
