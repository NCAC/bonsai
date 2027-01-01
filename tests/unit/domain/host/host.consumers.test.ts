/**
 * Test — Views, Behaviors and Composers consume adapters through
 * `get adapters()` (ADR-36): same keys, same rules as `get features()`.
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import type { TAdapterContract } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import { HistoryAdapter } from "@bonsai/host";
import {
  type TEventContext,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive, type TDrive } from "../../../helpers/drive";

const tick = (milliseconds = 0): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const adapters = {
  history: {
    adapter: HistoryAdapter,
    listens: ["navigated", "requestResult"] as const,
    triggers: ["push", "back"] as const,
    queries: ["location"] as const
  }
} satisfies TAdapterContract;
type TAdapters = typeof adapters;
const uiEvents = {
  label: ui<HTMLElement>()([]),
  open: ui<HTMLButtonElement>()(["click"]),
  back: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
const uiElements = {
  label: "[data-ui='label']",
  open: "[data-ui='open']",
  back: "[data-ui='back']"
} satisfies TUIElements<TUiEvents>;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TNavContract = TViewContract<{}, TUiEvents, {}, {}, TAdapters>;

const seen: { locations: string[]; composed: string[] } = { locations: [], composed: [] };

class NavView extends View<TNavContract> implements TViewCallbacks<TNavContract> {
  get features() {
    return {};
  }
  override get adapters() {
    return adapters;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  get markup() {
    return `<b data-ui="label"></b><button data-ui="open">open</button><button data-ui="back">back</button>`;
  }
  onOpenClick(_fact: unknown, context: TFactContext<TNavContract>): void {
    context.trigger("history:push", { location: "/opened" });
  }
  onBackClick(_fact: unknown, context: TFactContext<TNavContract>): void {
    context.trigger("history:back", null);
  }
  onHistoryNavigatedEvent(_payload: unknown, context: TEventContext<TNavContract>): void {
    this.show(context);
  }
  onHistoryRequestResultEvent(_payload: unknown, context: TEventContext<TNavContract>): void {
    this.show(context);
  }
  private show(context: TEventContext<TNavContract>): void {
    const location = context.query("history:location", null).location;
    seen.locations.push(location);
    this.getUI("label").text(location);
  }
}

const composerAdapters = {
  history: {
    adapter: HistoryAdapter,
    listens: ["navigated", "requestResult"] as const,
    queries: ["location"] as const
  }
};
type TComposerAdapters = typeof composerAdapters;
const views = { nav: NavView };
type TViews = typeof views;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TSlot = TComposerContract<{}, TViews, TComposerAdapters>;
class NavComposer extends Composer<TSlot> {
  get features() {
    return {};
  }
  override get adapters() {
    return composerAdapters;
  }
  get views() {
    return views;
  }
  resolve(context: TComposeContext<TSlot>): TComposition<TSlot> {
    seen.composed.push(context.query("history:location", null).location);
    return [{ view: "nav", key: "nav" }];
  }
}
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: NavComposer } } as const;
  }
}

const click = (key: string): void => {
  document.querySelector<HTMLElement>(`[data-ui='${key}']`)!.click();
};

let current: TDrive | null = null;
const start = (foundation: new () => Foundation = Page): TDrive => {
  current = drive({}, { document, foundation, router: true, adapters: [HistoryAdapter] });
  return current;
};

describe("Consumers of adapters (ADR-36)", () => {
  beforeEach(() => {
    resetDOM();
    window.history.replaceState(
      null,
      "",
      "/"
    );
    document.body.innerHTML = `<div id="main"></div>`;
    seen.locations = [];
    seen.composed = [];
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("a View triggers a command of the adapter, listens to its Event and asks its Query", () => {
    start();
    click("open");
    expect(window.location.pathname).toBe("/opened");
    expect(seen.locations).toEqual(["/", "/opened"]);
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("/opened");
  });

  it("a typed back button sends history:back", async () => {
    start();
    click("open");
    click("back");
    await tick(20);
    expect(window.location.pathname).toBe("/");
    expect(seen.locations).toEqual(["/", "/opened", "/"]);
  });

  it("a Composer listens to the adapter and queries it to recompose", () => {
    start();
    click("open");
    expect(seen.composed).toEqual(["/", "/", "/opened"]);
  });

  it("a namespace declared both in features and in adapters is refused", () => {
    class Twice extends NavView {
      override get features() {
        return { history: adapters.history as never } as never;
      }
    }
    class TwiceComposer extends NavComposer {
      override get views() {
        return { nav: Twice } as never;
      }
    }
    class TwicePage extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TwiceComposer } } as const;
      }
    }
    let message = "";
    try {
      start(TwicePage);
    } catch (error) {
      message = String(((error as { cause?: Error }).cause ?? (error as Error)).message);
    }
    expect(message).toMatch(/Twice declares "history" both in `features` and in `adapters`/);
  });
});
