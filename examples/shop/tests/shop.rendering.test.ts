/** Rendu serveur et hydratation (ADR-24, ADR-39). */
import { cartCount, expect, open, test } from "./shop.fixtures";

test.describe("rendu serveur", () => {
  test(
    "sans JavaScript, la page est complète et ses liens mènent aux pages du serveur",
    async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto("/categorie/pots");
      await expect(page).toHaveTitle("Pots — Boutique Bonsai");
      await expect(page.locator("#main h1")).toHaveText("Pots");
      await expect(page.locator(".CatalogProduct-name")).toHaveText([
        "Pot émaillé bleu",
        "Pot en grès brut"
      ]);
      await page.click(".CatalogProduct-name[href='/produit/pot-brut']");
      await expect(page).toHaveURL(/\/produit\/pot-brut$/);
      await expect(page.locator("#main h1")).toHaveText("Pot en grès brut");
      await expect(page.locator(".ProductSheet-price")).toHaveText("19,00 €");
      await context.close();
    }
  );

  test(
    "l'état des Entities accompagne la page, pour le client (serverState)",
    async ({ request }) => {
      const html = await (await request.get("/produit/ficus")).text();
      const json = /<script type="application\/json" id="bonsai-state">(.*?)<\/script>/s.exec(html)
        ?.[1];
      const state = JSON.parse(json ?? "null") as Record<string, unknown>;
      expect(Object.keys(state).sort()).toEqual([
        "account",
        "cart",
        "catalog",
        "checkout",
        "router"
      ]);
      expect(state["cart"]).toEqual({ lines: [] });
    }
  );
});

test.describe("hydratation", () => {
  test(
    "le client adopte les parts du serveur sans rien réécrire (H1 à H4)",
    async ({ page }, testInfo) => {
      await open(page, "/categorie/arbres");
      // Le serveur rend à 1 024 px : sur un téléphone, seul le menu change, replié par le viewport.
      // Chaque état est porté par l'élément qu'il concerne (ROCS §6.2.2 (3)).
      expect((await page.evaluate(() => window.__mutations))?.sort()).toEqual(
        testInfo.project.name === "mobile"
          ? [
            "attributes BUTTON aria-expanded",
            "attributes BUTTON hidden",
            "attributes NAV data-state",
            "attributes UL hidden"
          ]
          : []
      );
      // Les parts adoptées sont vivantes : un clic sur une carte rendue par le serveur est traité.
      await page.click(".CatalogProduct[data-item-id='genevrier'] .CatalogProduct-add");
      await expect(cartCount(page)).toHaveText("1");
    }
  );

  test("une fiche inconnue et une adresse inconnue ont leur page", async ({ page }) => {
    await open(page, "/produit/baobab");
    await expect(page.locator(".ProductPage-missing")).toHaveText("Ce produit n'existe pas.");
    await expect(page).toHaveTitle("Produit introuvable — Boutique Bonsai");
    await open(page, "/jardinerie/arrosoirs");
    await expect(page.locator("#main h1")).toHaveText("Page introuvable");
  });
});
