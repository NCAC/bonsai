/** Server rendering and hydration (ADR-24, ADR-39). */
import { cartCount, expect, open, test } from "./shop.fixtures";

test.describe("server rendering", () => {
  test(
    "without JavaScript, the page is complete and its links lead to the pages of the server",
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
    "the state of the Entities comes with the page, for the client (serverState)",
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

test.describe("hydration", () => {
  test(
    "the client adopts the parts of the server without writing anything again (H1 to H4)",
    async ({ page }, testInfo) => {
      await open(page, "/categorie/arbres");
      // The server renders at 1,024 px: on a phone, only the menu changes, folded by the viewport.
      // Each state is carried by the element it concerns (ROCS §6.2.2 (3)).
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
      // The adopted parts are alive: a click on a card rendered by the server is handled.
      await page.click(".CatalogProduct[data-item-id='genevrier'] .CatalogProduct-add");
      await expect(cartCount(page)).toHaveText("1");
    }
  );

  test("an unknown product and an unknown address have their page", async ({ page }) => {
    await open(page, "/produit/baobab");
    await expect(page.locator(".ProductPage-missing")).toHaveText("Ce produit n'existe pas.");
    await expect(page).toHaveTitle("Produit introuvable — Boutique Bonsai");
    await open(page, "/jardinerie/arrosoirs");
    await expect(page.locator("#main h1")).toHaveText("Page introuvable");
  });
});
