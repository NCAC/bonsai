/** Le défilement (adaptateur de l'interface, ADR-38) : une nouvelle page commence en haut. */
import { RouterFeature, ScrollAdapter, scrollProjections } from "@bonsai/core";

export class ShopScroll extends ScrollAdapter {
  protected override get projections() {
    return scrollProjections({
      dependencies: { listens: [RouterFeature.channel] },
      // Une nouvelle page commence en haut ; le retour arrière garde la restauration du navigateur.
      on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
    });
  }
}
