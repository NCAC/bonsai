/**
 * Le titre du document (adaptateur de l'interface, ADR-37) : la page et le
 * nombre d'articles du panier, projetés à chaque navigation et changement.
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

const titleDependencies = {
  listens: [RouterFeature.channel, cartChannel],
  queries: [RouterFeature.channel, cartChannel, catalogChannel]
} as const;

/** Le titre d'une page, sans le panier. */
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

  /** « Panier (3) — Boutique Bonsai » : la page, le nombre d'articles s'il y en a. */
  #title(document: TDocumentProjector<typeof titleDependencies>): void {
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
