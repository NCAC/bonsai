/**
 * Navigation round trip, from the interface to the address and back (lot M6.3a)
 *
 *   click on a link → fact → View `router:navigate` → router Feature →
 *   `routeChanged` → history adapter writes the entry → View projects the route
 *   → the user goes back → independent fact → `navigate { pop }` → View projects.
 *
 * The links declare the cancellation of their default action (D20): without it,
 * the host would load the link's address after the round trip, ending the model.
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import type { TFeatureContract } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import { HistoryAdapter } from "@bonsai/host";
import { RouterFeature } from "@bonsai/router";
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM, until } from "../helpers/dom-setup";

/** The router: the View commands a navigation and listens to the route. */
const features = {
  router: {
    feature: RouterFeature,
    listens: ["routeChanged"] as const,
    triggers: ["navigate"] as const,
    queries: ["currentRoute"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
/** The links of the View, and where the current route shows. */
const uiEvents = {
  current: ui<HTMLElement>()([]),
  toA: ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] }),
  toB: ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] })
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
/** The selector of each key. */
const uiElements = {
  current: "[data-ui='current']",
  toA: "[data-ui='toA']",
  toB: "[data-ui='toB']"
} satisfies TUIElements<TUiEvents>;
/** The contract of the navigation View. */
type TContract = TViewContract<TFeatures, TUiEvents>;

/** Navigates on a click and shows the current route. */
class NavView extends View<TContract> implements TViewCallbacks<TContract> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  get markup() {
    return `<a href="/a" data-ui="toA">A</a><a href="/b?x=1" data-ui="toB">B</a><span data-ui="current"></span>`;
  }
  onToAClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.trigger("router:navigate", { location: "/a", mode: "push" });
  }
  onToBClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.trigger("router:navigate", { location: "/b?x=1", mode: "push" });
  }
  onRouterRouteChangedEvent(_payload: unknown, context: TEventContext<TContract>): void {
    const route = context.query("router:currentRoute", null);
    this.getUI("current").text(`${route.path}${route.hash}`);
  }
}

/** The router, declared without listening: the Composer always composes the same View. */
const composerFeatures = {
  router: { feature: RouterFeature, listens: [] as const, queries: [] as const }
};
type TComposerFeatures = typeof composerFeatures;
/** The only View of the slot. */
const views = { nav: NavView };
type TViews = typeof views;
/** The contract of the Composer. */
type TSlotContract = TComposerContract<TComposerFeatures, TViews>;
/** Always composes the navigation View. */
class NavComposer extends Composer<TSlotContract> {
  get features() {
    return composerFeatures;
  }
  get views() {
    return views;
  }
  resolve(_context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
    return [{ view: "nav", key: "nav" }];
  }
}
/** The page: one slot for the navigation. */
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: NavComposer } } as const;
  }
}

// ─── Test harness ───────────────────────────────────────────────────────────
const here = (): string => window.location.pathname + window.location.search;

describe("Navigation — from the click to the address and back", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    window.history.replaceState(
      null,
      "",
      "/"
    );
  });

  it("a click writes an entry and the View shows the route; the user going back is followed", async () => {
    const app = new Application({
      document,
      foundation: Page,
      router: true,
      adapters: [HistoryAdapter]
    });
    app.start();
    const select = <TElement extends Element>(selector: string): TElement =>
      document.querySelector(selector) as TElement;
    /** Clicks a link as the user does; true when the host's default action was cancelled (D20). */
    const follow = (selector: string): boolean =>
      !select(selector).dispatchEvent(
        new window.MouseEvent("click", { bubbles: true, cancelable: true })
      );

    expect(follow("[data-ui='toA']")).toBe(true);
    expect(here()).toBe("/a");
    expect(select("[data-ui='current']").textContent).toBe("/a");

    expect(follow("[data-ui='toB']")).toBe(true);
    expect(here()).toBe("/b?x=1");
    expect(select("[data-ui='current']").textContent).toBe("/b");

    window.history.back(); // the user's button
    await until(() => here() === "/a");
    expect(select("[data-ui='current']").textContent).toBe("/a");

    expect(app.root!.trace.filter((entry) => entry.type === "unit-failed")).toEqual([]);
    app.stop();
  });
});
