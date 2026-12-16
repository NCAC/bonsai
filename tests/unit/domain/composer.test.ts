/**
 * Test — Composer on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import { BonsaiError } from "@bonsai/error";
import { Feature, type TFeatureCallbacks, type TFeatureContext } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import {
  DESCRIBE,
  type TCausalContext,
  type TChannelToken,
  type TUnitContext
} from "@bonsai/kernel";
import { type TViewContract, View } from "@bonsai/view";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { resetDOM } from "../../helpers/dom-setup";
import { drive } from "../../helpers/drive";

// ─── Domain: an ordered list of names, with a "variant" per name ────────────

type TRow = { id: string; variant: string };
class ListEntity extends Entity<{ rows: TRow[] }> {
  protected defineInitialState() {
    return { rows: [{ id: "a", variant: "x" }, { id: "b", variant: "x" }] };
  }
}
type TListChannel = {
  commands: { setRows: TRow[]; setRowsTwice: TRow[] };
  events: { rowsChanged: null };
  queries: { rows: { params: null; result: TRow[] } };
};
const listListens = [] as const;
class ListFeature extends Feature<ListEntity, TListChannel, "list">
  implements TFeatureCallbacks<TListChannel, typeof listListens, ListEntity>
{
  static readonly channel: TChannelToken<TListChannel, "list"> = {
    namespace: "list",
    events: ["rowsChanged"]
  };
  get listens() {
    return listListens;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return ListEntity;
  }
  onSetRowsCommand(rows: TRow[], context: TFeatureContext<TListChannel, ListEntity>): void {
    context.mutate("list:setRows", (draft) => {
      draft.rows = rows;
    });
    context.emit("rowsChanged", null);
  }
  /** Two Events in one unit: both are reserved before the first is delivered (C.6). */
  onSetRowsTwiceCommand(rows: TRow[], context: TFeatureContext<TListChannel, ListEntity>): void {
    context.mutate("list:setRows", (draft) => {
      draft.rows = rows;
    });
    context.emit("rowsChanged", null);
    context.emit("rowsChanged", null);
  }
  onRowsQuery(): TRow[] {
    return this.entity.state.rows;
  }
}

// ─── Views: one element per row, marked with the variant it was created with ─

type TRowContract = TViewContract<
  Record<string, never>,
  Record<string, never>,
  Readonly<Record<string, string>>
>;
const created: string[] = [];
class RowView extends View<TRowContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
  get template() {
    return "row";
  }
}
/** When set, creating an OtherView fails inside the Composer's unit (C.1). */
let failOther = false;
class OtherView extends RowView {
  override get template() {
    if (failOther) throw new Error("other cannot render");
    return "other";
  }
}

const features = {
  list: { feature: ListFeature, listens: ["rowsChanged"] as const, queries: ["rows"] as const }
};
const views = { row: RowView, other: OtherView };
type TSlotContract = TComposerContract<typeof features, typeof views>;

let viewOf: (row: TRow) => "row" | "other" = () => "row";
let paramsOf: (row: TRow) => Record<string, string> = (row) => ({ variant: row.variant });
const causes: TCausalContext[] = [];
class ListComposer extends Composer<TSlotContract> {
  get features() {
    return features;
  }
  get views() {
    return views;
  }
  resolve(context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
    causes.push(context.cause);
    return context.query("list:rows", null).map((row) => ({
      view: viewOf(row),
      key: row.id,
      params: paramsOf(row)
    }));
  }
}
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: ListComposer } } as const;
  }
}

const setup = () => drive({ list: ListFeature }, { foundation: Page, document });
const parts = () =>
  Array.from(document.querySelectorAll("#main > [data-bonsai-part]")) as HTMLElement[];
const keys = () => parts().map((element) => element.getAttribute("data-bonsai-part"));

describe("Composer on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    created.length = 0;
    viewOf = () => "row";
    paramsOf = (row) => ({ variant: row.variant });
    failOther = false;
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
    viewOf = (row) => (row.id === "b" ? "other" : "row");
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
    viewOf = () => "ghost" as never;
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
    failOther = true;
    viewOf = (row) => (row.id === "c" ? "other" : "row");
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
    failOther = false;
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
    paramsOf = (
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
    const lines = (driver: ReturnType<typeof setup>, key: string) =>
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
      paramsOf = (row) => ({ variant: row.variant, round: String(row.id === "c" ? round++ : 0) });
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

  it("I35 — has no triggers lane and no emit: a Composer addresses nothing (D12)", () => {
    const composer = new ListComposer() as unknown as Record<string, unknown>;
    for (const name of ["trigger", "emit", "request"]) expect(composer[name]).toBeUndefined();
  });
});
