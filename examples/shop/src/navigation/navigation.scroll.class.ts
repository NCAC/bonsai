/** The scrolling (an adapter of the interface, ADR-38): a new page starts at the top. */
import { RouterFeature, ScrollAdapter, scrollProjections } from "@bonsai/core";

/** Listens to the route only. */
export class ShopScroll extends ScrollAdapter {
  protected override get projections() {
    return scrollProjections({
      dependencies: { listens: [RouterFeature.channel] },
      // A new page starts at the top; going back keeps the restoration of the browser.
      on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
    });
  }
}
