/** Navigation, scrolling and viewport (ADR-37, ADR-38). */
import { expect, open, test } from "./shop.fixtures";

test(
  "links navigate without reloading; going back returns to the previous page",
  async ({ page }) => {
    await open(page, "/");
    // A mark set on the document: a reload would make it disappear.
    await page.evaluate(() => {
      document.documentElement.dataset["visit"] = "same document";
    });
    await page.click(".CatalogProduct-name[href='/produit/genevrier']");
    await expect(page.locator("#main h1")).toHaveText("Genévrier de Chine");
    await page.click(".ProductPage-backLink");
    await expect(page.locator("#main h1")).toHaveText("Tout le catalogue");
    await page.goBack();
    await expect(page).toHaveURL(/\/produit\/genevrier$/);
    await expect(page.locator("#main h1")).toHaveText("Genévrier de Chine");
    await expect(page.locator("html")).toHaveAttribute("data-visit", "same document");
  }
);

test("a new page starts at the top", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 320 });
  await open(page, "/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.click(".CatalogProduct-name[href='/produit/pince']");
  await expect(page.locator("#main h1")).toHaveText("Pince concave");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test(
  "the menu of the categories follows the breakpoint of the viewport",
  async ({ page }, testInfo) => {
    await open(page, "/");
    const frame = page.locator(".CategoryMenu");
    const menu = page.locator(".CategoryMenu-list");
    const toggle = page.locator(".CategoryMenu-toggle");

    if (testInfo.project.name === "mobile") {
      await expect(frame).toHaveAttribute("data-state", "compact");
      await expect(menu).toBeHidden();
      await toggle.click();
      await expect(menu).toBeVisible();
      await page.click(".CategoryMenu-link[href='/categorie/outils']");
      await expect(page.locator("#main h1")).toHaveText("Outils");
    } else {
      await expect(frame).toHaveAttribute("data-state", "wide");
      await expect(toggle).toBeHidden();
      await expect(menu).toBeVisible();
      // The narrowed viewport goes below the breakpoint: the menu folds, without a reload.
      await page.setViewportSize({ width: 500, height: 800 });
      await expect(frame).toHaveAttribute("data-state", "compact");
      await expect(menu).toBeHidden();
      await expect(toggle).toBeVisible();
    }
  }
);
