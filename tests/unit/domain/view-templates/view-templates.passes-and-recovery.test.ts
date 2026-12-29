/**
 * Test — template bindings of a View (strate 1c, lot 2, ADR-26)
 *
 * A binding declares the Query that feeds a zone and the Events that re-run
 * it. The framework projects it when the View is created, then after each
 * Event of its `on`, in one pass, skipping a shallow-equal output.
 *
 * @jest-environment jsdom
 */

import { Composer } from "@bonsai/composer";
import { bind, type TProjectionTemplate, type TViewTemplates, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import {
  calls,
  counts,
  HandledView,
  ItemsTemplate,
  ListView,
  mount,
  seen,
  startupError,
  TContract,
  templates,
  text,
  TextTemplate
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

  it("L2 — shallowEqual compares own keys and values, arrays apart from objects", () => {
    const outputs: unknown[] = [
      { a: 1 },
      { a: 1 },
      { b: 1 },
      { a: 1, b: 1 },
      { 0: 1 },
      [1],
      5,
      5,
      null,
      null
    ];
    let next = 0;
    const projected: unknown[] = [];
    const Probe: TProjectionTemplate<unknown> = {
      create: () => document.createTextNode(""),
      setup: () => null,
      project: (_node, data) => {
        projected.push(data);
      }
    };
    class Shapes extends HandledView {
      override get templates(): TViewTemplates<TContract> {
        return {
          footer: bind<TContract>()({
            template: Probe,
            query: "list:items",
            params: null,
            on: ["list:touched"],
            select: () => outputs[next++]
          })
        };
      }
    }
    const driver = mount(Shapes);
    for (let index = 1; index < outputs.length; index++) {
      driver.send(
        "list",
        "touch",
        null
      );
    }
    // { a: 1 } created; equal { a: 1 } skipped; the second 5 and the second null skipped.
    expect(projected).toEqual([{ b: 1 }, { a: 1, b: 1 }, { 0: 1 }, [1], 5, null]);
    expect(driver.failures()).toEqual([]);
  });

  it("parameters that cannot be serialized are not shared within a pass", () => {
    class Unshared extends HandledView {
      override get templates(): TViewTemplates<TContract> {
        const params = () => ({ upper: false, big: BigInt(1) }) as unknown as { upper: boolean };
        return {
          title: bind<TContract>()({
            template: TextTemplate("a"),
            query: "list:label",
            params,
            on: ["list:renamed"]
          }),
          footer: bind<TContract>()({
            template: TextTemplate("b"),
            query: "list:label",
            params,
            on: ["list:renamed"]
          })
        };
      }
    }
    mount(Unshared);
    expect(counts.label).toBe(2);
  });

  it("a function of the creation parameters receives an empty object when there are none", () => {
    const received: unknown[] = [];
    class Parameterised extends HandledView {
      override get templates(): TViewTemplates<TContract> {
        const params = (viewParams: Readonly<Record<string, unknown>>) => {
          received.push(viewParams);
          return { upper: false };
        };
        return {
          title: bind<TContract>()({
            template: TextTemplate("a"),
            query: "list:label",
            params,
            on: ["list:renamed"]
          })
        };
      }
    }
    mount(Parameterised, null as never);
    expect(received).toEqual([{}]);
  });

  it("a container left without nodes by a failed creation is set up again at the next projection", () => {
    let broken = true;
    const Fragile: TProjectionTemplate<readonly string[], { list: HTMLElement }> = {
      ...ItemsTemplate,
      setup(container) {
        if (broken) throw new Error("setup failed");
        return ItemsTemplate.setup(container);
      }
    };
    class Recovering extends HandledView {
      override get templates(): TViewTemplates<TContract> {
        return {
          items: bind<TContract>()({
            template: Fragile,
            query: "list:items",
            params: null,
            on: ["list:added"],
            select: (items) => items.map((item) => item.id)
          })
        };
      }
    }
    const driver = mount(Recovering);
    broken = false;
    calls.length = 0;
    driver.send(
      "list",
      "add",
      { id: "b", quantity: 1 }
    );
    expect(calls).toEqual(["handler.added", "items.setup", "items.project:a,b"]);
    expect(text("items")).toBe("a,b");
  });

  it("G7 — a creation that fails after its bindings leaves no projected output", () => {
    class Colliding extends ListView {
      override get composers() {
        return { items: { slot: "[data-ui='items']", composer: Composer as never } };
      }
    }
    expect(startupError(() => mount(Colliding))!.code).toBe("SLOT_KEY_COLLISION");
  });
});
