/** Le panier : ajout, quantités, retrait, total, titre, et sa restauration au rechargement. */
import { cartCount, expect, open, test } from "./shop.fixtures";

test("ajouter, changer une quantité, retirer : le total et le titre suivent", async ({ page }) => {
  await open(page, "/");
  await page.click(".CatalogProduct[data-item-id='erable'] .CatalogProduct-add");
  await page.click(".CatalogProduct[data-item-id='ciseaux'] .CatalogProduct-add");
  await expect(cartCount(page)).toHaveText("2");
  await expect(page).toHaveTitle("Catalogue (2) — Boutique Bonsai");

  await page.click(".ShopNavigation-cartLink");
  await expect(page).toHaveURL(/\/panier$/);
  await expect(page.locator(".CartLine-name")).toHaveText([
    "Érable du Japon",
    "Ciseaux à bourgeons"
  ]);
  await expect(page.locator(".CartPage-total")).toHaveText("113,00 €");

  const quantity = page.locator(".CartLine[data-item-id='ciseaux'] .CartLine-quantity");
  await quantity.fill("3");
  await quantity.press("Enter");
  await quantity.blur();
  await expect(page.locator(".CartLine[data-item-id='ciseaux'] .CartLine-total")).toHaveText(
    "72,00 €"
  );
  await expect(page.locator(".CartPage-total")).toHaveText("161,00 €");
  await expect(cartCount(page)).toHaveText("4");

  await page.click(".CartLine[data-item-id='erable'] .CartLine-remove");
  await expect(page.locator(".CartLine-name")).toHaveText(["Ciseaux à bourgeons"]);
  await expect(page.locator(".CartPage-total")).toHaveText("72,00 €");
  await expect(page).toHaveTitle("Panier (3) — Boutique Bonsai");
});

test("après un rechargement, le panier est restauré depuis le stockage local", async ({ page }) => {
  await open(page, "/produit/pince");
  await page.click(".ProductSheet-add");
  await page.click(".ProductSheet-add");
  await expect(cartCount(page)).toHaveText("2");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-bonsai", "started");
  // Le serveur ne voit pas le stockage du navigateur : il rend un panier vide, le client le
  // restaure (C.1).
  await expect(cartCount(page)).toHaveText("2");
  await expect(page).toHaveTitle("Pince concave (2) — Boutique Bonsai");
});

test("vider le panier en mettant la quantité à zéro", async ({ page }) => {
  await open(page, "/produit/ficus");
  await page.click(".ProductSheet-add");
  await open(page, "/panier");
  const quantity = page.locator(".CartLine[data-item-id='ficus'] .CartLine-quantity");
  await quantity.fill("0");
  await quantity.blur();
  await expect(page.locator(".CartPage-empty")).toHaveText("Votre panier est vide.");
  await expect(cartCount(page)).toHaveText("0");
});
