/**
 * Le rendu serveur : la même Application, démarrée dans un DOM émulé
 * (happy-dom) à l'adresse demandée. Bonsai n'a pas de rendu serveur propre :
 * il adopte un HTML qui porte `data-bonsai-part` (ADR-39), quel que soit qui
 * l'a produit. Ici, le serveur le produit en exécutant le client.
 */
import { Window } from "happy-dom";
import { createShop, type TTraceEntry } from "./shop.application";

export type TRendered = {
  readonly title: string;
  /**
   * Les slots de la Foundation, éléments compris : le noyau les marque aussi (`data-bonsai-part`).
   */
  readonly slots: string;
  /** L'état des Entities, par namespace : le `serverState` du client (H5). */
  readonly state: Record<string, unknown>;
};

/**
 * Le squelette des slots de la Foundation. Les `id` sont les prises du JavaScript
 * (les slots de la Foundation) ; le style passe par les classes ROCS (§5).
 */
export const SHELL =
  `<header id="header" class="ShopHeader"></header><main id="main" class="ShopMain"></main>`;

/**
 * Les globaux du navigateur que Bonsai lit sans passer par le `document` de
 * l'Application : le noyau et les templates compilés créent leurs nœuds avec
 * le `document` global, et `ProjectionSwitch` teste `instanceof Comment`.
 */
const HOST_GLOBALS = ["document", "Comment"] as const;

/** Exécute `run` avec les globaux de `window` à la place de ceux du processus (rendu synchrone). */
function withHostGlobals<TResult>(window: Window, run: () => TResult): TResult {
  const saved = HOST_GLOBALS.map((name) =>
    [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const
  );
  for (const name of HOST_GLOBALS) {
    Object.defineProperty(
      globalThis,
      name,
      {
        value: window[name],
        configurable: true,
        writable: true
      }
    );
  }
  try {
    return run();
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor === undefined) Reflect.deleteProperty(globalThis, name);
      else {
        Object.defineProperty(
          globalThis,
          name,
          descriptor
        );
      }
    }
  }
}

/** Les échecs d'une entrée de trace : unité en échec, ou effet engagé qui a échoué (C.3). */
function failuresOf(entry: TTraceEntry): string[] {
  if (entry.type === "unit-failed") return [String(entry.error)];
  if (entry.type !== "effects") return [];
  return entry.report
    .filter((line) => line.outcome === "failed" && !line.admitted)
    .map((line) => `effet « ${line.label} » de ${line.owner} : ${String(line.error)}`);
}

export function render(url: string): TRendered {
  const window = new Window({ url, width: 1024, height: 768 });
  const document = window.document as unknown as Document;
  document.body.innerHTML = SHELL;
  document.title = "Boutique Bonsai";
  try {
    return withHostGlobals(window, () => {
      const failures: string[] = [];
      const shop = createShop(document, {
        devTools: true,
        onTrace: (entry) => failures.push(...failuresOf(entry))
      });
      shop.start();
      const devTools = shop.devTools!;
      // Une unité ou un effet en échec rendrait une page incomplète sans le dire : le rendu échoue
      // avec.
      if (failures.length > 0) {
        shop.stop();
        throw new Error(`rendu de ${url} : ${failures.join(" ; ")}`);
      }
      // Seules les DevTools exposent l'état des Entities : il n'y a pas d'autre lecture publique.
      const rendered: TRendered = {
        title: document.title,
        slots: document.getElementById("header")!.outerHTML +
          document.getElementById("main")!.outerHTML,
        state: devTools.getSnapshot().entities
      };
      shop.stop();
      return rendered;
    });
  } finally {
    void window.happyDOM.close();
  }
}
