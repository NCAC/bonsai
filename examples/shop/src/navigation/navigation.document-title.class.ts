/**
 * The title of the document (an adapter of the interface, ADR-37): the page and
 * the number of items in the cart, projected on each navigation and change.
 */
import {
  DocumentAdapter,
  documentProjections,
  RouterFeature,
  type TDocumentProjector
} from "@bonsai/core";
import { cartChannel } from "../cart/cart.constants";
import { catalogChannel, CATEGORIES } from "../catalog/catalog.constants";
import { pageOf } from "./navigation.routes";

// ─── 1. Dependencies ───────────────────────────────────────────────────────

/** The route and the cart, listened to; the catalogue too, queried for the name of a product. */
const titleDependencies = {
  listens: [RouterFeature.channel, cartChannel],
  queries: [RouterFeature.channel, cartChannel, catalogChannel]
} as const;
type TTitleDependencies = typeof titleDependencies;

// ─── 2. Title of a page ────────────────────────────────────────────────────

/** The title of a page, without the cart. */
function pageTitle(path: string, productName: (id: string) => string | null): string {
  const page = pageOf(path);
  switch (page.kind) {
    case "catalog":
      return CATEGORIES.find((category) => category.slug === page.category)?.label ?? "Catalogue";
    case "product":
      return productName(page.id) ?? "Produit introuvable";
    case "cart":
      return "Panier";
    case "checkout":
      return "Commande";
    case "account":
      return "Mon compte";
    case "notFound":
      return "Page introuvable";
  }
}

// ─── 3. The adapter ────────────────────────────────────────────────────────

/** Projects the title at start-up, then on each navigation and each change of the cart. */
export class ShopDocument extends DocumentAdapter {
  protected override get projections() {
    return documentProjections({
      dependencies: titleDependencies,
      started: (document) => this.#title(document),
      on: {
        router: { routeChanged: (_payload, document) => this.#title(document) },
        cart: { changed: (_summary, document) => this.#title(document) }
      }
    });
  }

  /** « Panier (3) — Boutique Bonsai »: the page, and the number of items if there are any. */
  #title(document: TDocumentProjector<TTitleDependencies>): void {
    const route = document.query(
      RouterFeature.channel,
      "currentRoute",
      null
    );
    const { count } = document.query(
      cartChannel,
      "summary",
      null
    );
    const page = pageTitle(route.path, (id) =>
      document.query(
        catalogChannel,
        "product",
        { id }
      )?.name ?? null);
    document.setTitle(`${page}${count > 0 ? ` (${count})` : ""} — Boutique Bonsai`);
  }
}
