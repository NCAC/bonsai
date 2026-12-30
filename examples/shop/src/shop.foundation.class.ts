/**
 * La Foundation de la boutique : deux slots, l'en-tête et la page courante.
 * Leurs `id` sont les prises du JavaScript ; le style passe par leurs classes
 * ROCS (`ShopHeader`, `ShopMain`, §5).
 */
import { Foundation } from "@bonsai/core";
import { HeaderComposer } from "./header/header.composer.class";
import { PageComposer } from "./shop.page-composer.class";

export class ShopFoundation extends Foundation {
  get composers() {
    return {
      header: { slot: "#header", composer: HeaderComposer },
      main: { slot: "#main", composer: PageComposer }
    } as const;
  }
}
