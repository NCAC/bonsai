/** A rule of the domain, not of the interface: a card number has 16 digits. */
export const isCardNumber = (card: string): boolean => /^\d{16}$/.test(card.replace(/\s/g, ""));
