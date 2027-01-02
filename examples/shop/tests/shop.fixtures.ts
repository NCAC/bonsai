/** Helpers of the journeys: open a hydrated page, count the mutations, read the header. */
import { expect, type Page, test as base } from "@playwright/test";

declare global {
  interface Window {
    /** Effective mutations of the `<body>` since the end of the parsing of the HTML. */
    __mutations?: string[];
  }
}

/**
 * Observes the `<body>` as soon as the HTML of the server is parsed, before the
 * modules run: everything the hydration writes again is noted. A write that
 * leaves the same value is not an effective mutation.
 */
function observeHydration(): void {
  window.__mutations = [];
  document.addEventListener("readystatechange", () => {
    if (document.readyState !== "interactive") return;
    new MutationObserver((records) => {
      for (const record of records) {
        const target = record.target as Element;
        if (record.type === "attributes") {
          const now = target.getAttribute(record.attributeName!);
          if (now === record.oldValue) continue;
        }
        if (record.type === "characterData" && record.oldValue === record.target.textContent) {
          continue;
        }
        window.__mutations!.push(
          `${record.type} ${target.nodeName} ${record.attributeName ?? ""}`.trim()
        );
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeOldValue: true,
      characterData: true,
      characterDataOldValue: true
    });
  });
}

/** Opens an address and waits until the application has taken over. */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-bonsai", "started");
}

/** The number of items shown in the header. */
export const cartCount = (page: Page) => page.locator(".ShopNavigation-cartCount");

/** The test of Playwright, with a page that must log no error. */
export const test = base.extend<{ errors: string[] }>({
  // Each journey fails if the page logs an error.
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.addInitScript(observeHydration);
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };
