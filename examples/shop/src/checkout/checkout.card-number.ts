/** Une règle du domaine, pas de l'interface : le numéro de carte a 16 chiffres. */
export const isCardNumber = (card: string): boolean => /^\d{16}$/.test(card.replace(/\s/g, ""));
