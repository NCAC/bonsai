/** Montant affiché en euros : « 89,00 € ». */
export const euros = (amount: number): string => `${amount.toFixed(2).replace(".", ",")} €`;
