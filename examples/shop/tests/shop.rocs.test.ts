/**
 * Conformité ROCS du HTML et du CSS **tels que le navigateur les a**, page par
 * page et état par état : pas seulement les templates, mais aussi ce que le
 * serveur, le noyau et les projections ont écrit.
 *
 * Le validateur `@rocss/rocs` (R01 à R09) est heuristique ; ce parcours y ajoute
 * des contrôles stricts propres à la boutique : une seule classe par élément,
 * aucun style en ligne, et une feuille sans sélecteur combiné ni `id`, dont les
 * seuls attributs ciblés sont des états posés sur l'élément lui-même.
 */
import type { Page } from "@playwright/test";
import { analyzeHtml, analyzeScss } from "@rocss/rocs";
import { expect, open, test } from "./shop.fixtures";

/** Les attributs que le CSS de la boutique a le droit de cibler (ROCS §6.2.2 (2), (3)). */
const STATE_ATTRIBUTES = new Set(["data-state", "hidden"]);

const field = (page: Page, name: string) => page.locator(`input[data-field='${name}']`);

/** Le HTML vivant du document, et ce qu'en dit le validateur. */
async function checkHtml(page: Page, label: string): Promise<void> {
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  expect(analyzeHtml(html, label), label).toEqual([]);
  const offenders = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[class], [style]"))
      .filter((element) => element.classList.length > 1 || element.hasAttribute("style"))
      .map((element) => element.outerHTML.slice(0, 120))
  );
  expect(offenders, `${label} : plusieurs classes ou un style en ligne`).toEqual([]);
}

test(
  "la feuille chargée n'a ni sélecteur combiné, ni id, ni attribut hors des états",
  async ({ page }) => {
    await open(page, "/");
    const selectors = await page.evaluate(() => {
      const out: string[] = [];
      const walk = (rules: CSSRuleList): void => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSStyleRule) out.push(rule.selectorText);
          if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules);
      return out;
    });
    expect(selectors.length).toBeGreaterThan(40);
    // Le bootstrap (`:root`, `body`, le reset) est le seul à viser le document ou des balises.
    const bootstrap = new Set([":root", "body", "*, ::before, ::after", "button, input"]);
    const applicative = selectors.filter((selector) => !bootstrap.has(selector));
    for (const selector of applicative) {
      expect(selector, "une seule classe ROCS, sans combinateur").toMatch(
        /^\.[A-Za-z-]+(?:\[[^\]]+\]|:[a-z-]+)*$/
      );
      for (const [, name] of selector.matchAll(/\[([a-z-]+)/g)) {
        expect(STATE_ATTRIBUTES.has(name!), `${selector} : attribut ${name}`).toBe(true);
      }
    }
    const css = selectors.map((selector) => `${selector} {}`).join("\n");
    expect(analyzeScss(css, "feuille chargée")).toEqual([]);
  }
);

test("le HTML de chaque page et de chaque état est conforme", async ({ page }) => {
  for (
    const path of ["/", "/categorie/arbres", "/produit/erable", "/produit/baobab", "/jardinerie"]
  ) {
    await open(page, path);
    await checkHtml(page, path);
  }

  await open(page, "/commande");
  await checkHtml(page, "commande, panier vide");

  await open(page, "/produit/ficus");
  await page.click(".ProductSheet-add");
  await page.click(".ShopNavigation-cartLink");
  await checkHtml(page, "panier");

  await page.click(".CartPage-checkoutLink");
  await page.click(".ShippingForm-submit");
  await checkHtml(page, "livraison, avec erreur");
  await field(page, "name").fill("Camille Martin");
  await field(page, "address").fill("12 rue des Érables");
  await field(page, "city").fill("Lyon");
  await page.click(".ShippingForm-submit");
  await checkHtml(page, "paiement");
  await field(page, "cardholder").fill("Camille Martin");
  await field(page, "card").fill("4242424242424242");
  await page.click(".PaymentForm-submit");
  await expect(page.locator(".OrderConfirmation-summary")).toContainText("CMD-0001");
  await checkHtml(page, "confirmation");

  await page.click(".ShopNavigation-accountLink");
  await checkHtml(page, "connexion");
  await field(page, "name").fill("Camille");
  await field(page, "email").fill("camille@example.org");
  await page.click(".SignInForm-submit");
  await expect(page.locator(".OrderHistoryEntry-id")).toHaveText(["CMD-0001"]);
  await checkHtml(page, "compte, avec une commande");

  await page.setViewportSize({ width: 480, height: 800 });
  await expect(page.locator(".CategoryMenu")).toHaveAttribute("data-state", "compact");
  await page.click(".CategoryMenu-toggle");
  await checkHtml(page, "menu replié puis ouvert");
});
