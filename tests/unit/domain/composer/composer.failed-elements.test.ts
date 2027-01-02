/**
 * Test — Composer on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import { Composer } from "@bonsai/composer";
import { DESCRIBE, type TCausalContext, type TUnitContext } from "@bonsai/kernel";
import { View } from "@bonsai/view";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { causes, created, keys, ListComposer, scenario, setup } from "./composer.fixtures";
type TSetup = typeof setup;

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

  describe("C.3, D12 — a View whose element could not be created", () => {
    /** Makes the next insertion of the part of `key` throw, as a host refusing it would. */
    const refuseNext = (key: string): void => {
      const insert = Node.prototype.insertBefore;
      jest.spyOn(Node.prototype, "insertBefore").mockImplementation(
        function(
          this: Node,
          node,
          child
        ) {
          if (node instanceof Element && node.getAttribute("data-bonsai-part") === key) {
            (Node.prototype.insertBefore as jest.Mock).mockRestore();
            throw new Error(`host refused ${key}`);
          }
          return insert.call(
            this,
            node,
            child
          ) as never;
        } as typeof Node.prototype.insertBefore
      );
    };
    const lines = (driver: ReturnType<TSetup>, key: string) =>
      driver.root.trace.flatMap((entry) => (entry.type === "effects" ? entry.report : [])).filter((
        line
      ) => line.label === `materialize body/main/${key}`);
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it("is destroyed by its Composer, which received the failure; the next declared Event creates it again", () => {
      const driver = setup();
      refuseNext("c");
      driver.send(
        "list",
        "setRows",
        [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "c", variant: "x" }]
      );
      expect(lines(driver, "c")).toEqual([
        expect.objectContaining({ outcome: "failed", admitted: true })
      ]);
      expect(keys()).toEqual(["a", "b"]);
      expect(driver.failures()).toEqual([]);
      // No retry of its own: the composition is recomputed from the domain on the next declared Event.
      driver.send(
        "list",
        "setRows",
        [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "c", variant: "x" }]
      );
      expect(keys()).toEqual(["a", "b", "c"]);
      expect(lines(driver, "c").map((line) => line.outcome)).toEqual(["failed", "engaged"]);
    });

    it("a late report spares the instance created since under the same key", () => {
      let round = 0;
      scenario.paramsOf = (row) => ({
        variant: row.variant,
        round: String(row.id === "c" ? round++ : 0)
      });
      const driver = setup();
      refuseNext("c");
      // First Event: c created, its materialization refused. Second Event, already reserved:
      // c gets other params, so it is destroyed and created again, for real this time.
      // Only then is the report of the first one admitted to the Composer.
      driver.send(
        "list",
        "setRowsTwice",
        [{ id: "a", variant: "x" }, { id: "b", variant: "x" }, { id: "c", variant: "x" }]
      );
      expect(lines(driver, "c").map((line) => line.outcome)).toEqual(["failed", "engaged"]);
      expect(keys()).toEqual(["a", "b", "c"]);
      expect(driver.failures()).toEqual([]);
    });
    it("G7 — a report unit failing midway restores the bookkeeping it changed", () => {
      // White box: a unit context that fails the second destruction, as a kernel refusing it would.
      const declaration = new ListComposer()[DESCRIBE]();
      const rollback: Array<() => void> = [];
      const destroyed: string[] = [];
      let refuse = "";
      const unit = (id: string, parentId: string | null) =>
        ({
          cause: { id, parentId, originId: "o", originKind: "startup", depth: 0 } as TCausalContext,
          designation: () => ({}),
          project: () => undefined,
          resolve: () => ({ id: "slot", label: "body/main" }),
          query: () => [{ id: "a", variant: "x" }, { id: "b", variant: "x" }],
          create: (_declaration: unknown, options: { part: { portion: string } }) =>
            options.part.portion,
          destroy: (handle: string) => {
            if (handle === refuse) throw new Error(`cannot destroy ${handle}`);
            destroyed.push(handle);
          },
          journal: (undo: () => void) => {
            rollback.push(undo);
          }
        }) as unknown as TUnitContext;
      declaration.init!(unit("u1", null));
      const report = [
        { label: "materialize body/main/a", outcome: "failed" },
        { label: "materialize body/main/b", outcome: "not-attempted" }
      ];
      rollback.length = 0;
      refuse = "b";
      expect(() => declaration.locals!["$effects"]!(report, unit("r1", "u1"))).toThrow(
        "cannot destroy b"
      );
      for (const undo of rollback.reverse()) undo(); // the kernel rolls the unit back (G7)
      destroyed.length = 0;
      refuse = "";
      declaration.locals!["$effects"]!(report, unit("r2", "u1"));
      expect(destroyed).toEqual(["a", "b"]); // a was known again: the bookkeeping was restored
    });
  });
});
