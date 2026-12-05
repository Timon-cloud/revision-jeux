// Mauvaises réponses des QCM des jeux GRAPHIQUE de la séance 1 (validées en décembre 2026).
// Une liste par question, dans l'ordre des questions du .docx. La bonne réponse,
// elle, est toujours lue dans le .docx. Une question sans liste se joue en
// auto-évaluation (« Voir la réponse », puis « J'avais juste / faux »).

const distracteurs: Record<string, string[][]> = {
  "S1-20": [
    ["Il augmente, pour les deux types de compagnies", "Il baisse seulement pour les compagnies de réseau", "Il ne dépend pas de la distance"],
    ["La courbe du haut (rouge)", "Aucune : les low cost sont hors des courbes"],
    ["Ryanair (≈ 4 centimes), juste devant Wizz (≈ 4,5)", "Norse (≈ 5 centimes), juste devant Virgin (≈ 6)", "Vueling (≈ 6,5 centimes), juste devant Norwegian (≈ 6,3)"],
    ["Lufthansa et SWISS (≈ 9 à 9,2 centimes)", "SAS et Austrian (≈ 8,7 à 8,9 centimes)", "British Airways et Iberia (≈ 8 à 8,8 centimes)"],
    ["Oui : son CASK n'est qu'à peine plus élevé que celui de Ryanair, donc elle est presque aussi efficace", "Oui : c'est la compagnie la plus efficace du graphique, toutes distances confondues"],
    ["C'est une low cost pure, aussi efficace que Ryanair", "Elle est plus chère qu'Air France : c'est une compagnie de réseau"],
  ],
  "S1-56": [
    ["Ils baissent : les places de dernière minute sont bradées", "Ils montent régulièrement, sans accélération à la fin", "Ils restent stables jusqu'au départ"],
    ["Le vol de 9 h–12 h", "Le vol de 16 h–18 h", "Le vol après 21 h"],
    ["Le vol de 6 h–7 h", "Le vol de 9 h–12 h", "Le vol après 21 h"],
    ["≈ 15 €, contre ≈ 45 € pour celui de 6 h–7 h", "≈ 30 €, contre ≈ 15 € pour celui de 6 h–7 h", "≈ 90 €, contre ≈ 30 € pour celui de 6 h–7 h"],
    ["Les coûts de la compagnie augmentent à l'approche du départ : elle les répercute", "Le carburant coûte plus cher en dernière minute : la compagnie le répercute"],
    ["Oui, forcément : même vol, même classe, même prix"],
  ],
};

export default distracteurs;
