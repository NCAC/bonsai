/**
 * Type tests — Contract/Callbacks symmetry (compile-time).
 *
 * Covers:
 *   I88 — every package that exposes a `T{Component}Contract` also exposes the
 *         matching `T{Component}Callbacks`, which derives the required handlers
 *         from it. The imports below fail to compile if either half of a pair
 *         disappears from a package's public API; each `@ts-expect-error`
 *         locks that the callbacks are really derived from the contract.
 *
 * The handler-by-handler coverage is proven elsewhere:
 *   Feature → feature-callbacks.types.test.ts (I92)
 *   View    → view-contract.channels.types.test.ts (I84)
 *
 * @jest-environment node
 */

import type { TAnyEntity } from "@bonsai/entity";
import type { TFeatureCallbacks, TFeatureContract, TFeatureDependencies } from "@bonsai/feature";
import type { TChannelToken } from "@bonsai/kernel";
import {
  type TFact,
  type TFactContext,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui
} from "@bonsai/view";
import { describe, it } from "@jest/globals";

// ─── Fixtures ────────────────────────────────────────────────────────────────

type TCartChannel = {
  commands: { addItem: { id: string } };
  events: { itemAdded: { id: string } };
  queries: Record<never, never>;
};

const cartFeatureDependencies = {
  listens: [null as unknown as TChannelToken<TCartChannel, "cart">]
} as const satisfies TFeatureDependencies;
type TCartFeatureDependencies = typeof cartFeatureDependencies;

const saveUi = {
  saveButton: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TSaveUi = typeof saveUi;

type TSaveViewContract = TViewContract<Record<never, never>, TSaveUi>;

// ─── Feature : TFeatureContract ↔ TFeatureCallbacks ──────────────────────────

describe("Contract/Callbacks symmetry — I88", () => {
  it("Feature: both halves of the pair are exposed by @bonsai/feature", () => {
    type TContract = TFeatureContract;
    type TCallbacks = TFeatureCallbacks<TCartChannel, TAnyEntity, TCartFeatureDependencies>;
    const _contract: TContract | null = null;
    const _callbacks: TCallbacks | null = null;
    void _contract;
    void _callbacks;
  });

  it("Feature: callbacks require the handlers derived from the definition", () => {
    // @ts-expect-error — onAddItemCommand (derived from `commands.addItem`) is missing
    class _MissingHandlers implements TFeatureCallbacks<TCartChannel> {}
    void _MissingHandlers;
  });

  // ─── View : TViewContract ↔ TViewCallbacks ─────────────────────────────────

  it("View: both halves of the pair are exposed by @bonsai/view", () => {
    type TContract = TViewContract;
    type TCallbacks = TViewCallbacks<TViewContract>;
    const _contract: TContract | null = null;
    const _callbacks: TCallbacks | null = null;
    void _contract;
    void _callbacks;
  });

  it("View: callbacks require the DOM handlers derived from the contract", () => {
    // @ts-expect-error — onSaveButtonClick (derived from `saveButton: ["click"]`) is missing
    const _missing: TViewCallbacks<TSaveViewContract> = {};
    const _complete: TViewCallbacks<TSaveViewContract> = {
      onSaveButtonClick: (_fact: TFact, _context: TFactContext<TSaveViewContract>) => {}
    };
    void _missing;
    void _complete;
  });
});
