/**
 * Type tests — local state of a View (strate 2a, ADR-17)
 *
 * These tests do not run anything: a `@ts-expect-error` that no longer fires
 * fails `pnpm tsc:check:tests` ("Unused '@ts-expect-error' directive").
 *
 * Covers (I42, I57):
 *   - the shape of `TContract["local"]`: top-level keys, serializable values;
 *   - `context.local` / `context.updateLocal` exist only when the contract
 *     declares a local state, on the fact and Event contexts; the context of
 *     an `onLocal{Key}Updated` callback reads only;
 *   - the callbacks are optional, typed by their key;
 *   - `bindLocal<TContract>()`: `local` lists declared keys, `params` and
 *     `select` receive the local state, the template its output.
 *
 * @jest-environment node
 */

import {
  bindLocal,
  type TEventContext,
  type TFact,
  type TFactContext,
  type TLocalContext,
  type TLocalUpdate,
  type TLocalValue,
  type TProjectionTemplate,
  type TViewCallbacks,
  type TViewContract,
  View
} from "@bonsai/view";
import { describe, expect, it } from "@jest/globals";
import {
  features,
  type TContract,
  uiElements,
  uiEvents
} from "../../unit/domain/view-local/view-local.fixtures";
type TUiEvents = typeof uiEvents;
type TFeatures = typeof features;

const template = <TData>(): TProjectionTemplate<TData> => ({
  create: () => ({}) as Node,
  setup: () => null,
  project: () => {}
});

// ─── The shape of the local state ───────────────────────────────────────────

type _ok_shape = TViewContract<
  typeof features,
  typeof uiEvents,
  {},
  { step: number; tags: string[] }
>;
// @ts-expect-error — a local state holds serializable values only: no function
type _ko_function = TViewContract<TFeatures, TUiEvents, {}, { onDone: () => void }>;
// @ts-expect-error — no Date either (TJsonSerializable)
type _ko_date = TViewContract<TFeatures, TUiEvents, {}, { at: Date }>;

// ─── Contexts ───────────────────────────────────────────────────────────────

type TPlain = TViewContract<TFeatures, TUiEvents>;

const _contexts = (
  fact: TFactContext<TContract>,
  event: TEventContext<TContract>,
  callback: TLocalContext<TContract>,
  plainFact: TFactContext<TPlain>,
  plainEvent: TEventContext<TPlain>
): void => {
  const step: number = fact.local.step;
  fact.updateLocal((draft) => {
    draft.step += 1;
    draft.errors.push("x");
  });
  event.updateLocal((draft) => {
    draft.upper = true;
  });
  const upper: boolean = callback.local.upper;
  void [step, upper];

  // @ts-expect-error — the read state is frozen
  fact.local.step = 1;
  // @ts-expect-error — its arrays too
  fact.local.errors.push("x");
  fact.updateLocal((draft) => {
    // @ts-expect-error — the draft is typed by the contract
    draft.page = 2;
  });
  // @ts-expect-error — a callback reads, it never updates (no loop)
  callback.updateLocal(() => {});
  // @ts-expect-error — nor commands (D18)
  callback.trigger("list:rename", "x");
  // @ts-expect-error — without `local` in the contract, no local state
  void plainFact.local;
  // @ts-expect-error — nor updateLocal
  plainEvent.updateLocal(() => {});
};

// ─── N1 callbacks ───────────────────────────────────────────────────────────

class _CallbacksView extends View<TContract> implements TViewCallbacks<TContract> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  onNextClick(_fact: TFact, _context: TFactContext<TContract>): void {}
  onUpperClick(): void {}
  onNoopClick(): void {}
  onFailClick(): void {}
  onKeepClick(): void {}
  onSubmitClick(): void {}
  onListRenamedEvent(): void {}
  // Optional: onLocalUpperUpdated and onLocalErrorsUpdated are left out.
  onLocalStepUpdated(update: TLocalUpdate<number>, context: TLocalContext<TContract>): void {
    void [update.actual, update.previous, context.local.step];
  }
}

class _BadCallbackView extends View<TContract> implements TViewCallbacks<TContract> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  onNextClick(): void {}
  onUpperClick(): void {}
  onNoopClick(): void {}
  onFailClick(): void {}
  onKeepClick(): void {}
  onSubmitClick(): void {}
  onListRenamedEvent(): void {}
  // @ts-expect-error — the value of `step` is a number, not a string
  onLocalStepUpdated(_update: TLocalUpdate<string>): void {}
}

// ─── bindLocal<TContract>() ─────────────────────────────────────────────────

const _ok_query = bindLocal<TContract>()({
  template: template<string>(),
  query: "list:label",
  params: (_viewParams, local) => ({ upper: local.upper }),
  local: ["upper"],
  select: (label, local) => `${label}:${local.step}` // label: string
});

const _ok_without_on = bindLocal<TContract>()({
  template: template<string>(),
  query: "list:label",
  params: { upper: false },
  local: ["step"]
});

const _ok_local = bindLocal<TContract>()({
  template: template<number>(),
  local: ["step"],
  select: (local) => local.step
});

const _ko_key = bindLocal<TContract>()({
  template: template<TLocalValue<TContract>>(),
  // @ts-expect-error — `page` is not a key of the local state
  local: ["page"]
});

const _ko_empty = bindLocal<TContract>()({
  template: template<TLocalValue<TContract>>(),
  // @ts-expect-error — `local` is never empty
  local: []
});

const _ko_data = bindLocal<TContract>()({
  // @ts-expect-error — without select, the template receives the local state, not a number
  template: template<number>(),
  local: ["step"]
});

describe("View local state — types (ADR-17)", () => {
  it("compiles: the assertions are checked by tsc:check:tests", () => {
    expect(true).toBe(true);
    void [_contexts, _ok_query, _ok_without_on, _ok_local, _ko_key, _ko_empty, _ko_data];
    void [_CallbacksView, _BadCallbackView];
  });
});
