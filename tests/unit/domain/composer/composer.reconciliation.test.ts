/**
 * Test — Composer on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import { Composer } from "@bonsai/composer";
import { BonsaiError } from "@bonsai/error";
import { View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { causes, created, keys, ListComposer, parts, scenario, setup } from "./composer.fixtures";

describe("Composer on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    created.length = 0;
    scenario.viewOf = () => "row";
    scenario.paramsOf = (row) => ({ variant: row.variant });
    scenario.failOther = false;
    causes.length = 0;
  });

  it("I54 / ADR-04 — resolve reads the causal context: startup, then a continuation of the Event", () => {
    const driver = setup();
    expect(causes[0]!.originKind).toBe("startup");
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }]
    );
    const last = causes[causes.length - 1]!;
    expect(last.originKind).toBe("spontaneous"); // the probe's fact → Command → Event
    expect(last.depth).toBeGreaterThanOrEqual(2);
    expect(Object.isFrozen(last)).toBe(true);
  });

  it("I37 — creates the Views of the initial composition, in order", () => {
    const driver = setup();
    expect(keys()).toEqual(["a", "b"]);
    expect(driver.failures()).toEqual([]);
  });

  it("recomputes from the domain when a declared Event is delivered", () => {
    const driver = setup();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "c", variant: "x" }]
    );
    expect(keys()).toEqual(["a", "b", "c"]);
    expect(driver.failures()).toEqual([]);
  });

  it("keeps the instance of a View whose key, View and params are unchanged", () => {
    const driver = setup();
    const [firstPart, secondPart] = parts();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "c", variant: "x" }]
    );
    expect(parts()[0]).toBe(firstPart);
    expect(parts()[1]).toBe(secondPart);
  });

  it("places a new View in the middle where the composition says (explicit order)", () => {
    const driver = setup();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "n", variant: "x" }, { id: "b", variant: "x" }]
    );
    expect(keys()).toEqual(["a", "n", "b"]);
  });

  it("I19, I20 — destroys a View whose key disappeared, with its part", () => {
    const driver = setup();
    driver.send(
      "list",
      "setRows",
      [{ id: "b", variant: "x" }]
    );
    expect(keys()).toEqual(["b"]);
    expect(driver.failures()).toEqual([]);
  });

  it("destroys then creates again when the params change", () => {
    const driver = setup();
    const [firstPart, secondPart] = parts();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "y" }]
    );
    expect(parts()[0]).toBe(firstPart);
    expect(parts()[1]).not.toBe(secondPart);
    expect(keys()).toEqual(["a", "b"]);
  });

  it("destroys then creates again when the View of a key changes", () => {
    const driver = setup();
    const [, secondPart] = parts();
    scenario.viewOf = (row) => (row.id === "b" ? "other" : "row");
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "x" }]
    );
    expect(parts()[1]).not.toBe(secondPart);
    expect(parts()[1]!.textContent).toBe("other");
  });

  it("a duplicate key fails the unit and leaves the slot as it was (G7)", () => {
    const driver = setup();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "a", variant: "y" }]
    );
    expect(driver.failures().length).toBeGreaterThan(0);
    expect(keys()).toEqual(["a", "b"]);
  });

  it("ADR-05, I102 — a framework error is a BonsaiError with a stable code, dated by its unit (ADR-04)", () => {
    const driver = setup();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "a", variant: "y" }]
    );
    const failure = driver.failures().at(-1)!;
    expect(failure.error).toBeInstanceOf(BonsaiError);
    expect((failure.error as BonsaiError).code).toBe("DUPLICATE_KEY");
    expect((failure.error as BonsaiError).context).toBe(failure.context);
  });

  it("a View outside the catalogue fails the unit", () => {
    const driver = setup();
    scenario.viewOf = () => "ghost" as never;
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }]
    );
    expect(String((driver.failures().at(-1)!.error as Error).message)).toMatch(
      /not in the catalogue/
    );
    expect(keys()).toEqual(["a", "b"]);
  });

  it("I35 — the bookkeeping is rolled back with the unit: the next composition reconciles against what exists", () => {
    const driver = setup();
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "a", variant: "y" }]
    ); // fails
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "c", variant: "x" }]
    );
    expect(keys()).toEqual(["a", "b", "c"]);
  });

  it("a unit failing after it destroyed and created Views restores the bookkeeping (G7)", () => {
    const driver = setup();
    const [firstPart, secondPart] = parts();
    scenario.failOther = true;
    scenario.viewOf = (row) => (row.id === "c" ? "other" : "row");
    // b changes variant (destroyed, then created again), n is new, c fails to render: the unit fails.
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "y" }, { id: "n", variant: "x" }, {
        id: "c",
        variant: "x"
      }]
    );
    const failed = driver.failures().length;
    expect(failed).toBeGreaterThan(0);
    expect(parts()).toEqual([firstPart, secondPart]);
    // Reconciled against what really exists: a and b unchanged are kept, n and c are created for real.
    scenario.failOther = false;
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "n", variant: "x" }, {
        id: "c",
        variant: "x"
      }]
    );
    expect(driver.failures()).toHaveLength(failed);
    expect(keys()).toEqual(["a", "b", "n", "c"]);
    expect(parts()[0]).toBe(firstPart);
    expect(parts()[1]).toBe(secondPart);
    // And b changing variant now is a plain replacement.
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "y" }, { id: "n", variant: "x" }, {
        id: "c",
        variant: "x"
      }]
    );
    expect(driver.failures()).toHaveLength(failed);
    expect(keys()).toEqual(["a", "b", "n", "c"]);
    expect(parts()[1]).not.toBe(secondPart);
  });

  it("compares params by value: the same params with keys in another order keep the View", () => {
    let flip = false;
    scenario.paramsOf = (
      row
    ) => (flip ? { variant: row.variant, id: row.id } : { id: row.id, variant: row.variant });
    const driver = setup();
    const [firstPart, secondPart] = parts();
    flip = true;
    driver.send(
      "list",
      "setRows",
      [{ id: "a", variant: "x" }, { id: "b", variant: "x" }]
    );
    expect(parts()[0]).toBe(firstPart);
    expect(parts()[1]).toBe(secondPart);
    expect(driver.failures()).toEqual([]);
  });

  it("I35 — has no triggers lane and no emit: a Composer addresses nothing (D12)", () => {
    const composer = new ListComposer() as unknown as Record<string, unknown>;
    for (const name of ["trigger", "emit", "request"]) expect(composer[name]).toBeUndefined();
  });
});
