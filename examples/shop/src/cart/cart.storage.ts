/** The storage of the cart (an adapter of the domain, ADR-37): it survives a reload. */
import { LocalStorageAdapter } from "@bonsai/core";
import type { TLine } from "./cart.types";

/** What is stored: the lines, under one key. */
type TCartStorageEntries = { readonly lines: readonly TLine[] };

/** The local storage, scoped by a prefix of its own. */
export const cartStorage = LocalStorageAdapter.entries<TCartStorageEntries>()
  .scope(
    "cartStorage",
    { prefix: "boutique.panier:" }
  );
