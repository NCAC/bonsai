/** An amount shown in euros, the French way: « 89,00 € ». */
export const euros = (amount: number): string => `${amount.toFixed(2).replace(".", ",")} €`;
