/** La commande en trois étapes, et le compte client qui en garde l'historique. */
import type { Page } from "@playwright/test";
import { cartCount, expect, open, test } from "./shop.fixtures";

const field = (page: Page, name: string) => page.locator(`input[data-field='${name}']`);

async function fillShipping(page: Page): Promise<void> {
  await field(page, "name").fill("Camille Martin");
  await field(page, "address").fill("12 rue des Érables");
  await field(page, "city").fill("Lyon");
}

test("livraison, paiement, confirmation : le panier se vide et le compte garde la commande", async ({ page }) => {
  await open(page, "/categorie/arbres");
  await page.click("li[data-item-id='ficus'] button.add");
  await page.click("li[data-item-id='ficus'] button.add");
  await page.click("a.cart-link");
  await page.click("a[href='/commande']");
  await expect(page.locator("[data-ui='progress']")).toHaveText("Étape 1 sur 3 : livraison");

  // Une soumission incomplète reste dans la View : rien n'entre dans le domaine.
  await page.click("form[data-step='shipping'] button[type='submit']");
  await expect(page.locator("[data-ui='errors']")).toHaveText("Nom, adresse et ville sont requis.");

  await fillShipping(page);
  await page.click("form[data-step='shipping'] button[type='submit']");
  await expect(page.locator("[data-ui='progress']")).toHaveText("Étape 2 sur 3 : paiement");

  // Retour : l'étape de livraison est recréée, la saisie était locale.
  await page.click("button.back");
  await expect(page.locator("[data-ui='progress']")).toHaveText("Étape 1 sur 3 : livraison");
  await fillShipping(page);
  await page.click("form[data-step='shipping'] button[type='submit']");

  await field(page, "cardholder").fill("Camille Martin");
  await field(page, "card").fill("4242 4242 4242");
  await page.click("form[data-step='payment'] button[type='submit']");
  await expect(page.locator("[data-ui='errors']")).toHaveText(
    "Le numéro de carte doit compter 16 chiffres."
  );
  await field(page, "card").fill("4242 4242 4242 4242");
  await page.click("form[data-step='payment'] button[type='submit']");

  await expect(page.locator("[data-ui='progress']")).toHaveText("Étape 3 sur 3 : confirmation");
  await expect(page.locator(".confirmation")).toHaveText(
    "Commande CMD-0001 confirmée : 2 article(s), 70,00 €, livraison à Lyon."
  );
  // Chorégraphie (D17) : le panier s'est vidé, le compte a enregistré la commande.
  await expect(cartCount(page)).toHaveText("0");

  await page.click("a.account-link");
  await field(page, "name").fill("Camille");
  await field(page, "email").fill("camille@example.org");
  await page.click("form.sign-in button[type='submit']");
  await expect(page.locator(".order-id")).toHaveText(["CMD-0001"]);
  await expect(page.locator(".order-total")).toHaveText(["70,00 €"]);
});

test("sans article, la commande renvoie au catalogue", async ({ page }) => {
  await open(page, "/commande");
  await expect(page.locator(".checkout-step .empty")).toHaveText("Votre panier est vide.");
  await page.click(".checkout-step a[href='/']");
  await expect(page).toHaveURL(/\/$/);
});

test("le compte : connexion refusée puis acceptée, nom dans l'en-tête, déconnexion", async ({ page }) => {
  await open(page, "/compte");
  await field(page, "name").fill("Camille");
  await field(page, "email").fill("camille");
  await page.click("form.sign-in button[type='submit']");
  await expect(page.locator("[data-ui='error']")).toHaveText("Email invalide.");

  await field(page, "email").fill("camille@example.org");
  await page.click("form.sign-in button[type='submit']");
  await expect(page.locator("[data-ui='greeting']")).toHaveText(
    "Bonjour Camille (camille@example.org)"
  );
  await expect(page.locator("[data-ui='accountLabel']")).toHaveText("Camille");
  await expect(page.locator(".orders + .empty, .empty")).toHaveText(
    "Aucune commande pour l'instant."
  );

  // La session survit à un rechargement de l'onglet (stockage de session).
  await page.reload();
  await expect(page.locator("[data-ui='accountLabel']")).toHaveText("Camille");

  await page.click("button.sign-out");
  await expect(page.locator("#main h1")).toHaveText("Connexion");
  await expect(page.locator("[data-ui='accountLabel']")).toHaveText("Mon compte");
});
