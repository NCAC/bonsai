/**
 * The server rendering: the same Application, started in an emulated DOM
 * (happy-dom) at the requested address. Bonsai has no server rendering of its
 * own: it adopts an HTML that carries `data-bonsai-part` (ADR-39), whoever
 * produced it. Here, the server produces it by running the client.
 */
import { Window } from "happy-dom";
import { createShop, type TTraceEntry } from "./shop.application";

// ─── 1. The rendered page ──────────────────────────────────────────────────

/** What the server puts in the page. */
export type TRendered = {
  readonly title: string;
  /** The slots of the Foundation, elements included: the kernel marks them (`data-bonsai-part`). */
  readonly slots: string;
  /** The state of the Entities, by namespace: the `serverState` of the client (H5). */
  readonly state: Record<string, unknown>;
};

/**
 * The skeleton of the slots of the Foundation. The `id` are the handles of the
 * JavaScript (the slots of the Foundation); the style goes through the ROCS classes (§5).
 */
export const SHELL =
  `<header id="header" class="ShopHeader"></header><main id="main" class="ShopMain"></main>`;

// ─── 2. The globals of the host ────────────────────────────────────────────

/**
 * The globals of the browser that Bonsai reads without going through the
 * `document` of the Application: the kernel and the compiled templates create
 * their nodes with the global `document`, and `ProjectionSwitch` tests
 * `instanceof Comment`.
 */
const HOST_GLOBALS = ["document", "Comment"] as const;

/** Runs `run` with the globals of `window` instead of those of the process (synchronous). */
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

// ─── 3. Failures ───────────────────────────────────────────────────────────

/** The failures of an entry of the trace: a failed unit, or a failed committed effect (C.3). */
function failuresOf(entry: TTraceEntry): string[] {
  if (entry.type === "unit-failed") return [String(entry.error)];
  if (entry.type !== "effects") return [];
  return entry.report
    .filter((line) => line.outcome === "failed" && !line.admitted)
    .map((line) => `effect "${line.label}" of ${line.owner}: ${String(line.error)}`);
}

// ─── 4. Rendering ──────────────────────────────────────────────────────────

/** Renders the page of `url`; a failed unit or effect fails the rendering. */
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
      // A failed unit or effect would render an incomplete page silently: the rendering fails.
      if (failures.length > 0) {
        shop.stop();
        throw new Error(`rendering of ${url}: ${failures.join("; ")}`);
      }
      // Only the DevTools expose the state of the Entities: there is no other public reading.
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
