/** Aides des parcours : ouvrir une page hydratée, compter les mutations, lire l'en-tête. */
import { expect, type Page, test as base } from "@playwright/test";

declare global {
  interface Window {
    /** Mutations effectives du `<body>` depuis la fin de l'analyse du HTML. */
    __mutations?: string[];
  }
}

/**
 * Observe le `<body>` dès que le HTML du serveur est analysé, avant que les
 * modules ne s'exécutent : tout ce que l'hydratation réécrit y est noté. Une
 * écriture qui laisse la même valeur n'est pas une mutation effective.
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

/** Ouvre une adresse et attend que l'application ait pris la main. */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-bonsai", "started");
}

export const cartCount = (page: Page) => page.locator(".ShopNavigation-cartCount");

export const test = base.extend<{ errors: string[] }>({
  // Chaque parcours échoue si la page journalise une erreur.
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
