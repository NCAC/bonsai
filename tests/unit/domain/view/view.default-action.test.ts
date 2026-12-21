/**
 * Test — View on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import { Foundation } from "@bonsai/foundation";
import { ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";
import {
  CounterFeature,
  CounterView,
  HostComposer,
  page,
  seen,
  startupCause,
  uiEvents
} from "./view.fixtures";

describe("View on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  describe("D20 — the default action of a fact is cancelled by declaration", () => {
    const clickButton = (): boolean =>
      !document.querySelector("[data-ui='button']")!.dispatchEvent(
        new window.MouseEvent("click", { bubbles: true, cancelable: true })
      );

    it("a key declaring cancelDefault has the default action of its event cancelled; the handler still receives the fact", () => {
      class Cancelling extends CounterView {
        override get uiEvents() {
          return {
            label: uiEvents.label,
            button: ui<HTMLButtonElement>()(["click"], { cancelDefault: ["click"] })
          } as never;
        }
      }
      class TestComposer extends HostComposer {
        override get views() {
          return { counter: Cancelling as never };
        }
      }
      class TestFoundation extends Foundation {
        get composers() {
          return { main: { slot: "#main", composer: TestComposer } } as const;
        }
      }
      const driver = drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
      expect(clickButton()).toBe(true);
      expect(seen.fact).toEqual({ type: "click", ui: "button", data: {} });
      expect(driver.ask<number>(
        "counter",
        "count",
        null
      )).toBe(1);
    });

    it("without the declaration, the default action is left to the host", () => {
      page();
      expect(clickButton()).toBe(false);
      expect(seen.fact).toEqual({ type: "click", ui: "button", data: {} });
    });

    it("cancelling the default action of an undeclared event is refused when the View is described (O2)", () => {
      class Undeclared extends CounterView {
        override get uiEvents() {
          return {
            label: uiEvents.label,
            button: { events: ["click"], cancelDefault: ["keydown"] }
          } as never;
        }
      }
      class TestComposer extends HostComposer {
        override get views() {
          return { counter: Undeclared as never };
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
        /ui\.button cancels the default action of "keydown", which it does not declare in events \(D20\)/
      );
    });
  });
});
