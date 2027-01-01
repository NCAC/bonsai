/**
 * Test — template bindings of a View (strate 1c, lot 2, ADR-26)
 *
 * A binding declares the Query that feeds a zone and the Events that re-run
 * it. The framework projects it when the View is created, then after each
 * Event of its `on`, in one pass, skipping a shallow-equal output.
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { BonsaiError } from "@bonsai/error";
import { Foundation } from "@bonsai/foundation";
import { bind, type TViewTemplates, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";
import {
  calls,
  counts,
  features,
  FooterTemplate,
  HandledView,
  ItemsTemplate,
  ListFeature,
  ListView,
  mount,
  seen,
  TContract,
  templates,
  text
} from "./view-templates.fixtures";

describe("View template bindings (ADR-26)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    calls.length = 0;
    counts.items = 0;
    counts.label = 0;
    seen.handled = [];
  });

  it("templates.root covers the whole part (mode B)", () => {
    class Whole extends HandledView {
      override get markup() {
        return "";
      }
      override get templates(): TViewTemplates<TContract> {
        return {
          root: bind<TContract>()({
            template: ItemsTemplate,
            query: "list:items",
            params: null,
            on: ["list:added"],
            select: (items) => items.map((item) => item.id)
          })
        };
      }
      override onListAddedEvent(): void {}
    }
    const driver = mount(Whole);
    expect(document.querySelector("#main [data-bonsai-part]")!.innerHTML).toBe("<ul>a</ul>");
    driver.send(
      "list",
      "add",
      { id: "z", quantity: 1 }
    );
    expect(document.querySelector("#main [data-bonsai-part]")!.innerHTML).toBe("<ul>a,z</ul>");
    expect(driver.failures()).toEqual([]);
  });

  it("I41 — getUI() refuses a key covered by a template", () => {
    class Writer extends ListView {
      override onListAddedEvent(): void {
        this.getUI("items").text("x");
      }
    }
    const driver = mount(Writer);
    driver.send(
      "list",
      "add",
      { id: "b", quantity: 1 }
    );
    const error = driver.failures()[0]!.error as BonsaiError;
    expect(error).toBeInstanceOf(BonsaiError);
    expect(error.code).toBe("TEMPLATE_OWNED_KEY");
    expect(text("items")).toBe("a");
  });

  it("I41 — under templates.root, getUI() refuses every key", () => {
    class Writer extends HandledView {
      override get markup() {
        return "";
      }
      override get templates(): TViewTemplates<TContract> {
        return { root: { template: FooterTemplate } };
      }
      override onListAddedEvent(): void {
        this.getUI("flash").text("x");
      }
    }
    const driver = mount(Writer);
    driver.send(
      "list",
      "add",
      { id: "b", quantity: 1 }
    );
    expect((driver.failures()[0]!.error as BonsaiError).code).toBe("TEMPLATE_OWNED_KEY");
  });

  it("C.3 — a container missing at engagement fails that effect only, after validation", () => {
    class Missing extends ListView {
      override get markup() {
        return `<h1 data-ui="title"></h1><footer data-ui="footer"></footer><button data-ui="add">+</button>`;
      }
    }
    const lines: Array<{ label: string; outcome: string }> = [];
    const composerFeatures = {
      list: { feature: ListFeature, listens: [] as const, queries: [] as const }
    };
    type TComposerFeatures = typeof composerFeatures;
    const composerViews = { list: Missing };
    type TComposerViews = typeof composerViews;
    type TSlotContract = TComposerContract<TComposerFeatures, TComposerViews>;
    class Host extends Composer<TSlotContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return composerViews;
      }
      resolve(_context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
        return [{ view: "list", key: "l", params: { upper: true } }];
      }
    }
    class Page extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: Host } } as const;
      }
    }
    const driver = drive({ list: ListFeature }, {
      foundation: Page,
      document,
      onTrace: (entry) => {
        if (entry.type === "effects") {
          for (const line of entry.report) {
            if (line.owner === "Missing") {
              lines.push({ label: line.label, outcome: line.outcome });
            }
          }
        }
      }
    });
    expect(driver.failures()).toEqual([]); // the unit validated
    expect(lines.find((line) => line.label === "templates.items")?.outcome).toBe("failed");
    // Without a target, the effects of a component aim at one resource: the next ones are not attempted.
    expect(lines.find((line) => line.label === "templates.footer")?.outcome).toBe("not-attempted");
  });
});
