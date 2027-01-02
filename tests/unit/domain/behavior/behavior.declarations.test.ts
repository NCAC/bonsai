/**
 * Test — declaration of the Behaviors of a View (strate 2b, ADR-21)
 *
 * Read once when the View is described: one occurrence per Behavior, UI keys
 * disjoint from the View's, its slots' and the other Behaviors' (I43),
 * handlers present (I82, I84), templates on its own keys only and nothing
 * projected when the View covers its whole part (I41).
 *
 * @jest-environment jsdom
 */

import type { BonsaiError } from "@bonsai/error";
import {
  Behavior,
  type TBehaviorContract,
  type TFact,
  type TFactContext,
  type TViewTemplates,
  ui
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { startupError } from "../view-templates/view-templates.fixtures";
import {
  click,
  log,
  mount,
  PanelView,
  seen,
  TextTemplate,
  TrackingBehavior
} from "./behavior.fixtures";

/** A small Behavior on its own keys, without Features. */
const hintUi = { hint: ui<HTMLElement>()(["click"], { cancelDefault: ["click"] }) };
type THintUi = typeof hintUi;
type THintContract = TBehaviorContract<{}, THintUi>;
class HintBehavior extends Behavior<THintContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return hintUi;
  }
  get uiElements() {
    return { hint: "[data-ui='next']" };
  }
  onHintClick(fact: TFact, _context: TFactContext<THintContract>): void {
    log.push(`hint:${fact.ui}`);
    seen.params = this.params;
  }
}

/** The fixture View with other Behaviors, templates or slots. */
const variant = (overrides: {
  behaviors?: readonly unknown[];
  templates?: unknown;
  composers?: unknown;
}): typeof PanelView =>
  class extends PanelView {
    override get behaviors() {
      return (overrides.behaviors ?? super.behaviors) as never;
    }
    override get templates() {
      return (overrides.templates === undefined ? super.templates : overrides.templates) as never;
    }
    override get composers() {
      return (overrides.composers ?? {}) as never;
    }
  };

const code = (run: () => unknown): string | undefined => (startupError(run) as BonsaiError)?.code;

describe("Behavior — declarations (ADR-21)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    log.length = 0;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  it("a Behavior without parameters is declared by its class; this.params is empty", () => {
    const driver = mount(variant({ behaviors: [HintBehavior] }));
    log.length = 0;
    click("next");
    expect(log.slice(0, 2)).toEqual(["view:next", "hint:hint"]);
    expect(seen.params).toEqual({});
    expect(driver.failures()).toEqual([]);
  });

  it("D20 — a Behavior key that cancels the default action cancels it on the shared element", () => {
    mount(variant({ behaviors: [HintBehavior] }));
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    document.querySelector("[data-ui='next']")!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("the same Behavior twice is refused (DUPLICATE_BEHAVIOR)", () => {
    expect(code(() => mount(variant({ behaviors: [HintBehavior, HintBehavior] }))))
      .toBe("DUPLICATE_BEHAVIOR");
  });

  it("I30, I42 — a Behavior with a field of its own is refused (AD_HOC_FIELD)", () => {
    class Remembering extends HintBehavior {
      shown = 0;
    }
    expect(code(() => mount(variant({ behaviors: [Remembering] })))).toBe("AD_HOC_FIELD");
  });

  it("an entry that is neither a class nor with() is refused (INVALID_BEHAVIOR)", () => {
    expect(code(() => mount(variant({ behaviors: [{}] })))).toBe("INVALID_BEHAVIOR");
  });

  it("I43 — a key shared by the View and a Behavior is refused (BEHAVIOR_KEY_COLLISION)", () => {
    class Colliding extends HintBehavior {
      override get uiEvents() {
        return { next: ui<HTMLElement>()([]) } as never;
      }
      override get uiElements() {
        return { next: "[data-ui='next']" } as never;
      }
    }
    expect(code(() => mount(variant({ behaviors: [Colliding] })))).toBe("BEHAVIOR_KEY_COLLISION");
  });

  it("I43 — a key shared by two Behaviors is refused, and so is a slot key of a Behavior", () => {
    class Twin extends Behavior<THintContract> {
      get features() {
        return {};
      }
      get uiEvents() {
        return { hint: ui<HTMLElement>()([]) } as never;
      }
      get uiElements() {
        return { hint: "[data-ui='label']" } as never;
      }
    }
    expect(code(() => mount(variant({ behaviors: [HintBehavior, Twin] }))))
      .toBe("BEHAVIOR_KEY_COLLISION");
    const slotted = variant({
      behaviors: [HintBehavior],
      composers: { hint: { slot: "[data-ui='label']", composer: class {} } }
    });
    expect(code(() => mount(slotted))).toBe("BEHAVIOR_KEY_COLLISION");
  });

  it("I84 — a declared host event of a Behavior without handler is refused (MISSING_HANDLER)", () => {
    class Silent extends Behavior<THintContract> {
      get features() {
        return {};
      }
      get uiEvents() {
        return hintUi;
      }
      get uiElements() {
        return { hint: "[data-ui='next']" };
      }
    }
    expect(code(() => mount(variant({ behaviors: [Silent] })))).toBe("MISSING_HANDLER");
  });

  it("I82 — a listened Event of a Behavior without handler names the Behavior", () => {
    class Deaf extends TrackingBehavior {}
    Object.defineProperty(
      Deaf.prototype,
      "onListRenamedEvent",
      { value: undefined }
    );
    const error = startupError(() => mount(variant({ behaviors: [Deaf.with({ prefix: "" })] })));
    expect((error as BonsaiError).code).toBe("MISSING_HANDLER");
    expect((error as BonsaiError).message).toContain("Deaf");
  });

  it("a Behavior has no part: templates.root is refused (UNKNOWN_TEMPLATE_KEY)", () => {
    class Rooted extends HintBehavior {
      override get templates(): TViewTemplates<THintContract> {
        return { root: { template: TextTemplate("root") } } as never;
      }
    }
    expect(code(() => mount(variant({ behaviors: [Rooted] })))).toBe("UNKNOWN_TEMPLATE_KEY");
  });

  it("I41 — a View covering its part with templates.root excludes the templates of its Behaviors", () => {
    const rooted = variant({ templates: { root: { template: TextTemplate("root") } } });
    class RootView extends rooted {
      override get markup() {
        return "";
      }
    }
    expect(code(() => mount(RootView))).toBe("ROOT_TEMPLATE_EXCLUSIVE");
  });

  it("I41 — under templates.root, a Behavior reacts but cannot project (TEMPLATE_OWNED_KEY)", () => {
    class Projecting extends HintBehavior {
      override onHintClick(_fact: TFact, _context: TFactContext<THintContract>): void {
        log.push("hint:projects");
        this.getUI("hint").text("x");
      }
    }
    const rooted = variant({
      behaviors: [Projecting],
      templates: {
        root: {
          template: {
            create: () => {
              const button = document.createElement("button");
              button.setAttribute("data-ui", "next");
              return button;
            },
            setup: () => null,
            project: () => {}
          }
        }
      }
    });
    class RootView extends rooted {
      override get markup() {
        return "";
      }
      override onNextClick(): void {}
    }
    const driver = mount(RootView);
    click("next");
    expect(log).toContain("hint:projects");
    expect(driver.failures().map((failure) => (failure.error as BonsaiError).code))
      .toEqual(["TEMPLATE_OWNED_KEY"]);
  });
});
