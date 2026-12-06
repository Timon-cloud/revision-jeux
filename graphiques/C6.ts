// Mauvaises réponses des QCM des jeux GRAPHIQUE du cours 6 de géopolitique (non encore validées).
// Une liste par question, dans l'ordre des questions du .docx (voir graphiques/S1.ts).

const distracteurs: Record<string, string[][]> = {
  "GEO-C6-16": [
    ["1 %", "11,8 %", "17,8 %"],
    ["la trêve de Genève avec la Chine (12 mai 2025)", "l'accord de Busan avec Xi Jinping (oct.-nov. 2025)", "l'investiture de Donald Trump (20 janvier 2025)"],
    ["≈ 18 %, le plus haut depuis 1945", "≈ 145 %, le plus haut de l'histoire", "≈ 28 %, le plus haut depuis 2001"],
    ["elle valide tous les droits de douane de Trump", "elle impose un droit global de 10 % pendant 150 jours", "elle annule l'accord de Busan avec la Chine"],
    ["≈ 2,4 %", "≈ 17 %", "≈ 28 %"],
    ["oui : il est revenu à l'équilibre fin 2025", "oui : il a été divisé par deux depuis avril 2025", "non : il est resté parfaitement stable"],
  ],
};

export default distracteurs;
