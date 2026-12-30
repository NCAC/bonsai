/** Le Composer du slot de l'en-tête : une seule View, toujours la même. */
import { Composer, type TComposerContract, type TComposition } from "@bonsai/core";
import { HeaderView } from "./header.view.class";

const headerViews = { header: HeaderView };
type THeaderSlot = TComposerContract<Record<never, never>, typeof headerViews>;

export class HeaderComposer extends Composer<THeaderSlot> {
  get features() {
    return {};
  }
  get views() {
    return headerViews;
  }
  resolve(): TComposition<THeaderSlot> {
    return [{ view: "header", key: "header" }];
  }
}
