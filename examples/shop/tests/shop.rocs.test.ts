/**
 * ROCS conformity of the HTML and the CSS **as the browser has them**, page by
 * page and state by state: not only the templates, but also what the server,
 * the kernel and the projections wrote.
 *
 * The validator `@rocss/rocs` (R01 to R09) is heuristic; this journey adds
 * strict checks of the shop's own: a single class per element, no inline
 * style, and a stylesheet with no combined selector nor `id`, whose only
 * targeted attributes are states set on the element itself.
 */
import type { Page } from "@playwright/test";
import { analyzeHtml, analyzeScss } from "@rocss/rocs";
import { expect, open, test } from "./shop.fixtures";

/** The attributes the CSS of the shop may target (ROCS §6.2.2 (2), (3)). */
const STATE_ATTRIBUTES = new Set(["data-state", "hidden"]);

/** A field of a form, by its `data-field`. */
const field = (page: Page, name: string) => page.locator(`input[data-field='${name}']`);

/** The live HTML of the document, and what the validator says of it. */
async function checkHtml(page: Page, label: string): Promise<void> {
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  expect(analyzeHtml(html, label), label).toEqual([]);
  const offenders = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[class], [style]"))
      .filter((element) => element.classList.length > 1 || element.hasAttribute("style"))
      .map((element) => element.outerHTML.slice(0, 120))
  );
  expect(offenders, `${label}: several classes or an inline style`).toEqual([]);
}

test(
  "the loaded stylesheet has no combined selector, no id, no attribute other than states",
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
    // The bootstrap (`:root`, `body`, the reset) alone targets the document or tags.
    const bootstrap = new Set([":root", "body", "*, ::before, ::after", "button, input"]);
    const applicative = selectors.filter((selector) => !bootstrap.has(selector));
    for (const selector of applicative) {
      expect(selector, "a single ROCS class, with no combinator").toMatch(
        /^\.[A-Za-z-]+(?:\[[^\]]+\]|:[a-z-]+)*$/
      );
      for (const [, name] of selector.matchAll(/\[([a-z-]+)/g)) {
        expect(STATE_ATTRIBUTES.has(name!), `${selector}: attribute ${name}`).toBe(true);
      }
    }
    const css = selectors.map((selector) => `${selector} {}`).join("\n");
    expect(analyzeScss(css, "loaded stylesheet")).toEqual([]);
  }
);

test("the HTML of each page and each state conforms", async ({ page }) => {
  for (
    const path of ["/", "/categorie/arbres", "/produit/erable", "/produit/baobab", "/jardinerie"]
  ) {
    await open(page, path);
    await checkHtml(page, path);
  }

  await open(page, "/commande");
  await checkHtml(page, "checkout, empty cart");

  await open(page, "/produit/ficus");
  await page.click(".ProductSheet-add");
  await page.click(".ShopNavigation-cartLink");
  await checkHtml(page, "cart");

  await page.click(".CartPage-checkoutLink");
  await page.click(".ShippingForm-submit");
  await checkHtml(page, "shipping, with an error");
  await field(page, "name").fill("Camille Martin");
  await field(page, "address").fill("12 rue des Érables");
  await field(page, "city").fill("Lyon");
  await page.click(".ShippingForm-submit");
  await checkHtml(page, "payment");
  await field(page, "cardholder").fill("Camille Martin");
  await field(page, "card").fill("4242424242424242");
  await page.click(".PaymentForm-submit");
  await expect(page.locator(".OrderConfirmation-summary")).toContainText("CMD-0001");
  await checkHtml(page, "confirmation");

  await page.click(".ShopNavigation-accountLink");
  await checkHtml(page, "sign-in");
  await field(page, "name").fill("Camille");
  await field(page, "email").fill("camille@example.org");
  await page.click(".SignInForm-submit");
  await expect(page.locator(".OrderHistoryEntry-id")).toHaveText(["CMD-0001"]);
  await checkHtml(page, "account, with an order");

  await page.setViewportSize({ width: 480, height: 800 });
  await expect(page.locator(".CategoryMenu")).toHaveAttribute("data-state", "compact");
  await page.click(".CategoryMenu-toggle");
  await checkHtml(page, "menu folded, then opened");
});
