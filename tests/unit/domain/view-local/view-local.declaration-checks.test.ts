/**
 * Test — declaration of the local state of a View (strate 2a, ADR-17)
 *
 * A binding names the local keys that re-run it; a Query binding may be
 * re-run by local keys alone. The keys are checked against localState when
 * the View is created. A View without local state has no `local` in its
 * contexts.
 *
 * @jest-environment jsdom
 */

import type { BonsaiError } from "@bonsai/error";
import {
  type TFact,
  type TFactContext,
  type TViewContract,
  type TViewTemplates,
  View
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { startupError } from "../view-templates/view-templates.fixtures";
import {
  calls,
  click,
  features,
  mount,
  seen,
  type TContract,
  text,
  TextTemplate,
  uiElements,
  uiEvents,
  WizardView
} from "./view-local.fixtures";
type TUiEvents = typeof uiEvents;
type TFeatures = typeof features;

/** A View of the same contract with other bindings. */
const withTemplates = (declared: unknown): typeof WizardView =>
  class extends WizardView {
    override get templates(): TViewTemplates<TContract> {
      return declared as TViewTemplates<TContract>;
    }
  };

describe("View local state — declarations (ADR-17)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    calls.length = 0;
    seen.updates = [];
  });

  it("a Query binding re-run by local keys alone needs no `on` (ADR-26 amended)", () => {
    const LocalOnly = withTemplates({
      title: {
        template: TextTemplate("title"),
        query: "list:label",
        params: (_viewParams: unknown, local: { upper: boolean }) => ({ upper: local.upper }),
        local: ["upper"]
      }
    });
    const driver = mount(LocalOnly);
    expect(text("title")).toBe("start");
    click("upper");
    expect(text("title")).toBe("START");
    expect(driver.failures()).toEqual([]);
  });

  it("a binding without Query nor select takes the local state itself as its data", () => {
    const Raw = withTemplates({
      steps: {
        template: {
          create: (local: { step: number }) => document.createTextNode(`#${local.step}`),
          setup: (container: HTMLElement) => container.firstChild,
          project: (node: Text, local: { step: number }) => void (node.data = `#${local.step}`)
        },
        local: ["step"]
      }
    });
    mount(Raw);
    click("next");
    expect(text("steps")).toBe("#2");
  });

  it("a Query binding re-run by nothing is refused when the View is described (MISSING_ON)", () => {
    const Never = withTemplates({
      title: { template: TextTemplate("title"), query: "list:label" }
    });
    expect(startupError(() => mount(Never))!.code).toBe("MISSING_ON");
  });

  it("select without Query nor local keys is refused (MISSING_QUERY)", () => {
    const Orphan = withTemplates({
      steps: { template: TextTemplate("steps"), select: () => "x" }
    });
    expect(startupError(() => mount(Orphan))!.code).toBe("MISSING_QUERY");
  });

  it("local that is not a list of keys is refused (INVALID_LOCAL_KEYS)", () => {
    const Invalid = withTemplates({ steps: { template: TextTemplate("steps"), local: "step" } });
    expect(startupError(() => mount(Invalid))!.code).toBe("INVALID_LOCAL_KEYS");
  });

  it("a local key that localState does not declare fails the creation (UNDECLARED_LOCAL_KEY)", () => {
    const Unknown = withTemplates({
      steps: { template: TextTemplate("steps"), local: ["page"] }
    });
    expect(startupError(() => mount(Unknown))!.code).toBe("UNDECLARED_LOCAL_KEY");
  });

  it("a localState that is not an object fails the creation (INVALID_LOCAL_STATE)", () => {
    class ArrayState extends WizardView {
      override get localState() {
        return [] as never;
      }
    }
    expect(startupError(() => mount(ArrayState))!.code).toBe("INVALID_LOCAL_STATE");
  });

  it("I42 — a View without local state has neither local nor updateLocal in its contexts", () => {
    type TPlain = TViewContract<TFeatures, TUiEvents>;
    const keys: string[][] = [];
    class PlainView extends View<TPlain> {
      get features() {
        return features;
      }
      get uiEvents() {
        return uiEvents;
      }
      get uiElements() {
        return uiElements;
      }
      get markup() {
        return Object.keys(uiEvents).map((key) => `<i data-ui="${key}"></i>`).join("");
      }
      onNextClick(_fact: TFact, context: TFactContext<TPlain>): void {
        keys.push(Object.keys(context).sort());
      }
      onUpperClick(): void {}
      onNoopClick(): void {}
      onFailClick(): void {}
      onKeepClick(): void {}
      onSubmitClick(): void {}
      onListRenamedEvent(): void {}
    }
    const driver = mount(PlainView as never);
    click("next");
    expect(keys).toEqual([["cause", "query", "trigger"]]);
    expect(driver.failures()).toEqual([]);
  });

  it("the error of a refused declaration is a BonsaiError naming the View", () => {
    const Unknown = withTemplates({ steps: { template: TextTemplate("steps"), local: ["page"] } });
    const error = startupError(() => mount(Unknown)) as BonsaiError;
    expect(error.message).toContain("page");
  });
});
