/** The checkout in three steps, and the customer account that keeps its history. */
import type { Page } from "@playwright/test";
import { cartCount, expect, open, test } from "./shop.fixtures";

/** A field of a form, by its `data-field`. */
const field = (page: Page, name: string) => page.locator(`input[data-field='${name}']`);

/** A valid shipping address. */
async function fillShipping(page: Page): Promise<void> {
  await field(page, "name").fill("Camille Martin");
  await field(page, "address").fill("12 rue des Érables");
  await field(page, "city").fill("Lyon");
}

test(
  "shipping, payment, confirmation: the cart empties and the account keeps the order",
  async ({ page }) => {
    await open(page, "/categorie/arbres");
    await page.click(".CatalogProduct[data-item-id='ficus'] .CatalogProduct-add");
    await page.click(".CatalogProduct[data-item-id='ficus'] .CatalogProduct-add");
    await page.click(".ShopNavigation-cartLink");
    await page.click("a[href='/commande']");
    await expect(page.locator(".CheckoutPage-progress")).toHaveText("Étape 1 sur 3 : livraison");

    // An incomplete submission stays in the View: nothing enters the domain.
    await page.click(".ShippingForm-submit");
    await expect(page.locator(".ShippingForm-errors")).toHaveText(
      "Nom, adresse et ville sont requis."
    );

    await fillShipping(page);
    await page.click(".ShippingForm-submit");
    await expect(page.locator(".CheckoutPage-progress")).toHaveText("Étape 2 sur 3 : paiement");

    // Back: the shipping step is created again, what was typed was local.
    await page.click(".PaymentForm-back");
    await expect(page.locator(".CheckoutPage-progress")).toHaveText("Étape 1 sur 3 : livraison");
    await fillShipping(page);
    await page.click(".ShippingForm-submit");

    await field(page, "cardholder").fill("Camille Martin");
    await field(page, "card").fill("4242 4242 4242");
    await page.click(".PaymentForm-submit");
    await expect(page.locator(".PaymentForm-errors")).toHaveText(
      "Le numéro de carte doit compter 16 chiffres."
    );
    await field(page, "card").fill("4242 4242 4242 4242");
    await page.click(".PaymentForm-submit");

    await expect(page.locator(".CheckoutPage-progress")).toHaveText("Étape 3 sur 3 : confirmation");
    await expect(page.locator(".OrderConfirmation-summary")).toHaveText(
      "Commande CMD-0001 confirmée : 2 article(s), 70,00 €, livraison à Lyon."
    );
    // Choreography (D17): the cart has emptied, the account has recorded the order.
    await expect(cartCount(page)).toHaveText("0");

    await page.click(".ShopNavigation-accountLink");
    await field(page, "name").fill("Camille");
    await field(page, "email").fill("camille@example.org");
    await page.click(".SignInForm-submit");
    await expect(page.locator(".OrderHistoryEntry-id")).toHaveText(["CMD-0001"]);
    await expect(page.locator(".OrderHistoryEntry-total")).toHaveText(["70,00 €"]);
  }
);

test("without any item, the checkout leads back to the catalogue", async ({ page }) => {
  await open(page, "/commande");
  await expect(page.locator(".EmptyCartNotice-message")).toHaveText("Votre panier est vide.");
  await page.click(".EmptyCartNotice-catalogLink");
  await expect(page).toHaveURL(/\/$/);
});

test(
  "the account: sign-in refused then accepted, name in the header, sign-out",
  async ({ page }) => {
    await open(page, "/compte");
    await field(page, "name").fill("Camille");
    await field(page, "email").fill("camille");
    await page.click(".SignInForm-submit");
    await expect(page.locator(".SignInForm-error")).toHaveText("Email invalide.");

    await field(page, "email").fill("camille@example.org");
    await page.click(".SignInForm-submit");
    await expect(page.locator(".AccountPage-greeting")).toHaveText(
      "Bonjour Camille (camille@example.org)"
    );
    await expect(page.locator(".ShopNavigation-accountLink")).toHaveText("Camille");
    await expect(page.locator(".AccountPage-noOrders")).toHaveText(
      "Aucune commande pour l'instant."
    );

    // The session survives a reload of the tab (session storage).
    await page.reload();
    await expect(page.locator(".ShopNavigation-accountLink")).toHaveText("Camille");

    await page.click(".AccountPage-signOut");
    await expect(page.locator("#main h1")).toHaveText("Connexion");
    await expect(page.locator(".ShopNavigation-accountLink")).toHaveText("Mon compte");
  }
);
