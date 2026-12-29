/**
 * Type tests — Behavior (strate 2b, ADR-21)
 *
 * These tests do not run anything: a `@ts-expect-error` that no longer fires
 * fails `pnpm tsc:check:tests` ("Unused '@ts-expect-error' directive").
 *
 * Covers (I44, I45):
 *   - a Behavior has no `template`, `composers` nor `behaviors`: it has no part;
 *   - its `getUI` and `context.local` reach its own keys and part only;
 *   - `with()` is typed by the `params` of its contract;
 *   - `TBehaviorCallbacks` requires its handlers, like `TViewCallbacks`.
 *
 * @jest-environment node
 */

import { Behavior, type TBehaviorCallbacks, type TFact, type TFactContext } from "@bonsai/view";
import { describe, expect, it } from "@jest/globals";
import {
  PanelView,
  TrackingBehavior,
  trackingElements,
  trackingFeatures,
  trackingUi,
  type TTrackingContract
} from "../../unit/domain/behavior/behavior.fixtures";

// ─── No part ────────────────────────────────────────────────────────────────

const _noPart = (behavior: TrackingBehavior): void => {
  // @ts-expect-error — a Behavior has no initial HTML
  void behavior.template;
  // @ts-expect-error — nor slots
  void behavior.composers;
  // @ts-expect-error — nor Behaviors of its own
  void behavior.behaviors;
};

// ─── Blind: its keys and its part only ──────────────────────────────────────

class _BlindBehavior extends TrackingBehavior {
  probe(context: TFactContext<TTrackingContract>): void {
    this.getUI("counter").text("ok");
    const clicks: number = context.local.clicks;
    void clicks;
    // @ts-expect-error — `label` is a key of the View, not of the Behavior (I44)
    this.getUI("label");
  }
}

// ─── with() ─────────────────────────────────────────────────────────────────

const _ok_with = TrackingBehavior.with({ prefix: "x" });
// @ts-expect-error — the parameters are typed by the contract
const _ko_with_type = TrackingBehavior.with({ prefix: 1 });
// @ts-expect-error — and required
const _ko_with_missing = TrackingBehavior.with({});

// ─── Callbacks ──────────────────────────────────────────────────────────────

// @ts-expect-error — onTrackedClick and onListRenamedEvent are required
class _MissingHandlers extends Behavior<TTrackingContract>
  implements TBehaviorCallbacks<TTrackingContract>
{
  get features() {
    return trackingFeatures;
  }
  get uiEvents() {
    return trackingUi;
  }
  get uiElements() {
    return trackingElements;
  }
}

class _BadHandler extends Behavior<TTrackingContract>
  implements TBehaviorCallbacks<TTrackingContract>
{
  get features() {
    return trackingFeatures;
  }
  get uiEvents() {
    return trackingUi;
  }
  get uiElements() {
    return trackingElements;
  }
  onListRenamedEvent(): void {}
  // @ts-expect-error — a handler of a fact receives a TFact, not a string
  onTrackedClick(_fact: string, _context: TFactContext<TTrackingContract>): void {}
}

describe("Behavior — types (ADR-21)", () => {
  it("compiles: the assertions are checked by tsc:check:tests", () => {
    expect(true).toBe(true);
    void [
      _noPart,
      _BlindBehavior,
      _ok_with,
      _ko_with_type,
      _ko_with_missing,
      _MissingHandlers,
      _BadHandler,
      PanelView
    ];
    void (null as unknown as TFact);
  });
});
