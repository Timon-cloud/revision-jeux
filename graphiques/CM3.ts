// Mauvaises réponses des QCM des jeux GRAPHIQUE du CM3 de marketing (non encore validées).
// Une liste par question, dans l'ordre des questions du .docx (voir graphiques/S1.ts).

const distracteurs: Record<string, string[][]> = {
  "MK-CM3-08": [
    ["The price that maximises the company's profit", "The prices most people find too expensive", "The production cost of the product"],
    ["\"Not expensive\" and \"Too expensive\" (≈ $5.60)", "\"Too cheap\" and \"Too expensive\" (≈ $4.70)", "\"Not expensive\" and \"Not a bargain\" (≈ $4.60)"],
    ["\"Too cheap\" and \"Not a bargain\" (≈ $3.70)", "\"Not a bargain\" and \"Too expensive\" (≈ $6.00)", "\"Too cheap\" and \"Too expensive\" (≈ $4.70)"],
    ["Below the PMC, ≈ $1.00 to $3.70", "Above the PME, ≈ $5.60 to $9.00", "Only ≈ $4.70, where \"Too cheap\" and \"Too expensive\" cross"],
    ["Too many people find the product too expensive and stop buying", "Sales are at their highest: the price is optimal", "Nothing: every price below the PMC is acceptable"],
  ],
};

export default distracteurs;
