/** Le stockage du panier (adaptateur du domaine, ADR-37) : il survit au rechargement. */
import { LocalStorageAdapter } from "@bonsai/core";
import type { TLine } from "./cart.types";

export const cartStorage = LocalStorageAdapter.entries<{ readonly lines: readonly TLine[] }>()
  .scope(
    "cartStorage",
    { prefix: "boutique.panier:" }
  );
