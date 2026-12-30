/**
 * Le client : il démarre la même Application sur la page rendue par le
 * serveur. Le noyau adopte les parts pré-rendues (H1) et les Entities partent
 * de l'état du serveur (H5) ; le panier et le compte se restaurent ensuite
 * depuis les stockages du navigateur, que le serveur ne voit pas (C.1).
 */
import { createShop } from "./shop.application";

const element = document.getElementById("bonsai-state");
const serverState: Record<string, unknown> | null = element === null
  ? null
  : (JSON.parse(element.textContent ?? "null") as Record<string, unknown> | null);

const shop = createShop(document);
shop.start(serverState === null ? {} : { serverState });
// Un repère pour les tests et le développeur : l'application a pris la main.
document.documentElement.dataset["bonsai"] = "started";
