/** The Composer of the header slot: a single View, always the same. */
import { Composer, type TComposerContract, type TComposition } from "@bonsai/core";
import { HeaderView } from "./header.view.class";

// ─── 1. Features: none, the composition never changes ──────────────────────

/** The Composer listens to nothing. */
type THeaderSlotFeatures = Record<never, never>;

// ─── 2. Views of the catalogue ─────────────────────────────────────────────

/** The header, the only View of the slot. */
const headerViews = { header: HeaderView };
type THeaderViews = typeof headerViews;

// ─── 3. Contract ───────────────────────────────────────────────────────────

type THeaderSlot = TComposerContract<THeaderSlotFeatures, THeaderViews>;

// ─── 4. The Composer ───────────────────────────────────────────────────────

/** Always composes the header. */
export class HeaderComposer extends Composer<THeaderSlot> {
  // Declarations
  get features() {
    return {};
  }
  get views() {
    return headerViews;
  }

  // Composition
  resolve(): TComposition<THeaderSlot> {
    return [{ view: "header", key: "header" }];
  }
}
