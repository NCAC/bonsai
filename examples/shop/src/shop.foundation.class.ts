/**
 * The Foundation of the shop: two slots, the header and the current page.
 * Their `id` are the handles of the JavaScript; the style goes through their
 * ROCS classes (`ShopHeader`, `ShopMain`, §5).
 */
import { Foundation } from "@bonsai/core";
import { HeaderComposer } from "./header/header.composer.class";
import { PageComposer } from "./shop.page-composer.class";

/** Composes the header and the page in the body of the document. */
export class ShopFoundation extends Foundation {
  get composers() {
    return {
      header: { slot: "#header", composer: HeaderComposer },
      main: { slot: "#main", composer: PageComposer }
    } as const;
  }
}
