/**
 * Test — View on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Foundation } from "@bonsai/foundation";
import { type TEventContext, type TViewContract, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";
import {
  composerFeatures,
  CounterFeature,
  CounterView,
  features,
  HostComposer,
  seen,
  startupCause,
  TContract,
  TSlotContract,
  uiElements,
  uiEvents
} from "./view.fixtures";
type TDrive = typeof drive;
type TComposerFeatures = typeof composerFeatures;

describe("View on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  it("D13 — a slot key that is also a UI key is refused when the View is created", () => {
    class Empty extends Composer<TComposerContract<Record<string, never>, Record<string, never>>> {
      get features() {
        return {};
      }
      get views() {
        return {};
      }
      resolve() {
        return [];
      }
    }
    class Colliding extends CounterView {
      override get composers() {
        return { label: { slot: "[data-ui='label']", composer: Empty } } as const;
      }
    }
    class TestComposer extends HostComposer {
      override get views() {
        return { counter: Colliding };
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    expect(
      startupCause(() =>
        drive({ counter: CounterFeature }, { foundation: TestFoundation, document })
      )
    ).toMatch(
      /slot key "label" collides with a UI key \(D13\)/
    );
  });

  it("creation params are readable in handlers", () => {
    const got: unknown[] = [];
    class WithParams extends CounterView {
      override onCounterCountChangedEvent(): void {
        got.push(this.params);
      }
    }
    class TestComposer extends Composer<TSlotContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return { counter: WithParams };
      }
      resolve(): TComposition<TSlotContract> {
        return [{ view: "counter", key: "c", params: { label: "A" } } as never];
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    // the Composer listens to nothing: the View still receives counter Events
    drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(got).toEqual([{ label: "A" }]);
  });

  it("creation params are an empty object when the Composer gives none", () => {
    const got: unknown[] = [];
    class WithoutParams extends CounterView {
      override onCounterCountChangedEvent(): void {
        got.push(this.params);
      }
    }
    class TestComposer extends Composer<TSlotContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return { counter: WithoutParams };
      }
      resolve(): TComposition<TSlotContract> {
        return [{ view: "counter", key: "c" } as never];
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(got).toEqual([{}]);
  });

  it("I36 — a View may declare slots filled by nested Composers", () => {
    class InnerView extends View<TViewContract<Record<string, never>, Record<string, never>>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return {};
      }
      get markup() {
        return "inner";
      }
    }
    type TInnerViewClass = typeof InnerView;
    class InnerComposer
      extends Composer<TComposerContract<Record<string, never>, { inner: TInnerViewClass }>>
    {
      get features() {
        return {};
      }
      get views() {
        return { inner: InnerView };
      }
      resolve() {
        return [{ view: "inner" as const, key: "i" }];
      }
    }
    class Outer extends View<TViewContract<Record<string, never>, Record<string, never>>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return {};
      }
      get markup() {
        return `<section class="slot"></section>`;
      }
      override get composers() {
        return { body: { slot: ".slot", composer: InnerComposer } } as const;
      }
    }
    type TOuterClass = typeof Outer;
    class OuterComposer
      extends Composer<TComposerContract<Record<string, never>, { outer: TOuterClass }>>
    {
      get features() {
        return {};
      }
      get views() {
        return { outer: Outer };
      }
      resolve() {
        return [{ view: "outer" as const, key: "o" }];
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: OuterComposer } } as const;
      }
    }
    const driver = drive({}, { foundation: TestFoundation, document });
    expect(document.querySelector("#main .slot")!.textContent).toBe("inner");
    expect(driver.failures()).toEqual([]);
  });

  describe("a View whose element cannot be created is destroyed by its Composer (D12, C.3)", () => {
    class Probing extends CounterView {
      static reactions = 0;
      onCounterCountChangedEvent(
        payload: { count: number },
        context: TEventContext<TContract>
      ): void {
        Probing.reactions++;
        super.onCounterCountChangedEvent(payload, context);
      }
    }
    const probingViews = { counter: Probing };
    type TProbingViews = typeof probingViews;
    type TProbing = TComposerContract<TComposerFeatures, TProbingViews>;
    class ProbingComposer extends Composer<TProbing> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return probingViews;
      }
      resolve(_context: TComposeContext<TProbing>): TComposition<TProbing> {
        return [{ view: "counter", key: "c" }];
      }
    }
    class TwoSlots extends Foundation {
      get composers() {
        return {
          lost: { slot: "#nowhere", composer: ProbingComposer },
          main: { slot: "#main", composer: ProbingComposer }
        } as const;
      }
    }
    const failedMessages = (driver: ReturnType<TDrive>): string[] =>
      driver.root.trace.flatMap((entry) =>
        entry.type === "effects"
          ? entry.report.filter((line) => line.outcome === "failed").map((line) =>
            String((line.error as Error).message)
          )
          : []
      );

    it("the Composer destroys it on its engagement report; no unit fails", () => {
      Probing.reactions = 0;
      const driver = drive({ counter: CounterFeature }, { foundation: TwoSlots, document });
      expect(failedMessages(driver).join()).toMatch(/matches 0 elements/); // the slot was never found
      const lines = driver.root.trace.flatMap((
        entry
      ) => (entry.type === "effects" ? entry.report : []));
      expect(lines.find((line) => line.label === "materialize body/lost/c")).toMatchObject({
        outcome: "not-attempted",
        admitted: true
      });
      driver.send("counter", "increment");
      expect(Probing.reactions).toBe(1); // only the View of #main is alive
      driver.send("counter", "increment");
      expect(Probing.reactions).toBe(2); // recomposed, created again, destroyed again: never reacts
      expect(driver.failures()).toEqual([]); // effects failed, no unit did
    });

    class MainFirst extends Foundation {
      get composers() {
        return {
          main: { slot: "#main", composer: ProbingComposer },
          lost: { slot: "#nowhere", composer: ProbingComposer }
        } as const;
      }
    }

    it("C.3 — a failing slot does not deprive its sibling, whatever the declaration order", () => {
      for (const foundation of [TwoSlots, MainFirst]) {
        resetDOM();
        document.body.innerHTML = `<div id="main"></div>`;
        const driver = drive({ counter: CounterFeature }, { foundation, document });
        const outcomes = driver.root.trace.flatMap((
          entry
        ) => (entry.type === "effects"
          ? entry.report.map((line) => `${line.label}:${line.outcome}`)
          : [])
        );
        expect(outcomes).toEqual(expect.arrayContaining([
          "materialize body/lost:failed",
          "materialize body/lost/c:not-attempted", // the View of the failing slot lies below it
          "materialize body/main:engaged",
          "materialize body/main/c:engaged"
        ]));
        expect(document.querySelector("#main [data-ui='label']")!.textContent).toBe("0");
        driver.send("counter", "increment");
        expect(document.querySelector("#main [data-ui='label']")!.textContent).toBe("1");
        expect(driver.failures()).toEqual([]);
      }
    });
  });
});
