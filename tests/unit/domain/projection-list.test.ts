/**
 * Test — ProjectionList, keyed reconciliation (strate 1c, lot 3, ADR-23)
 *
 * @jest-environment jsdom
 */

import { BonsaiError } from "@bonsai/error";
import { ProjectionList, type TProjectionListOptions } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";

type TRow = { id: string; label: string };
type TNodes = { label: HTMLElement };

const log: string[] = [];

const options: TProjectionListOptions<TRow, TNodes> = {
  keyAttribute: "data-item-id",
  key: (row) => row.id,
  create: (row) => {
    log.push(`create:${row.id}`);
    const item = document.createElement("li");
    item.innerHTML = `<span class="label">${row.label}</span>`;
    return item;
  },
  setup: (element) => ({ label: element.querySelector(".label") as HTMLElement }),
  update: (
    nodes,
    row,
    index
  ) => {
    log.push(`update:${row.id}@${index}`);
    if (nodes.label.textContent !== row.label) nodes.label.textContent = row.label;
  }
};

const rows = (...ids: string[]): TRow[] => ids.map((id) => ({ id, label: id.toUpperCase() }));
const keys = (elementValue: HTMLElement): (string | null)[] =>
  Array.from(elementValue.children).map((element) => element.getAttribute("data-item-id"));

let listValue: HTMLUListElement;

describe("ProjectionList (ADR-23)", () => {
  beforeEach(() => {
    document.body.innerHTML = `<ul></ul>`;
    listValue = document.querySelector("ul")!;
    log.length = 0;
  });

  it("creates items in order, sets keyAttribute, and updates each with its index", () => {
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows("a", "b"));
    expect(keys(listValue)).toEqual(["a", "b"]);
    expect(listValue.textContent).toBe("AB");
    expect(log).toEqual(["create:a", "update:a@0", "create:b", "update:b@1"]);
    expect(list.nodes("b")!.label.textContent).toBe("B");
    expect(list.nodes("z")).toBeUndefined();
  });

  it("adopts the children carrying keyAttribute, without recreating them (ADR-24 H3)", () => {
    listValue.innerHTML =
      `<li data-item-id="a"><span class="label">A</span></li>\n  <li data-item-id="b"><span class="label">B</span></li>`;
    const [first, second] = Array.from(listValue.children);
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows("a", "b"));
    expect(log).toEqual(["update:a@0", "update:b@1"]);
    expect(Array.from(listValue.children)).toEqual([first, second]);
  });

  it("keeps the elements of known items: reorder, insert, remove", () => {
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows(
      "a",
      "b",
      "c",
      "d"
    ));
    const [first, second, , fourth] = Array.from(listValue.children);
    log.length = 0;
    list.reconcile(rows(
      "d",
      "a",
      "e",
      "b"
    ));
    expect(keys(listValue)).toEqual(["d", "a", "e", "b"]);
    const after = Array.from(listValue.children);
    expect([after[0], after[1], after[3]]).toEqual([fourth, first, second]);
    expect(log.filter((line) => line.startsWith("create"))).toEqual(["create:e"]);
    expect(list.nodes("c")).toBeUndefined(); // removed with its nodes
  });

  it("moves only misplaced elements", () => {
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows(
      "a",
      "b",
      "c"
    ));
    const moves: string[] = [];
    const insertBefore = listValue.insertBefore.bind(listValue);
    listValue.insertBefore = (<TNode extends Node>(node: TNode, child: Node | null): TNode => {
      moves.push((node as unknown as Element).getAttribute("data-item-id")!);
      return insertBefore(node, child);
    }) as typeof listValue.insertBefore;
    list.reconcile(rows(
      "a",
      "b",
      "c"
    )); // unchanged order: no move
    expect(moves).toEqual([]);
    list.reconcile(rows(
      "c",
      "a",
      "b"
    )); // c to the front
    expect(moves).toEqual(["c"]);
  });

  it("updates text through the guarded update, and empties the list", () => {
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows("a"));
    list.reconcile([{ id: "a", label: "renamed" }]);
    expect(listValue.textContent).toBe("renamed");
    list.reconcile([]);
    expect(listValue.children).toHaveLength(0);
  });

  it("DUPLICATE_KEY — in the items, or among the adopted children", () => {
    const list = new ProjectionList(listValue, options);
    const inItems = (() => {
      try {
        list.reconcile(rows("a", "a"));
      } catch (error) {
        return error;
      }
    })() as BonsaiError;
    expect(inItems).toBeInstanceOf(BonsaiError);
    expect(inItems.code).toBe("DUPLICATE_KEY");
    listValue.innerHTML = `<li data-item-id="x"></li><li data-item-id="x"></li>`;
    expect(() => new ProjectionList(listValue, options)).toThrow(
      /\[DUPLICATE_KEY\] ProjectionList/
    );
  });

  it("ignores children without keyAttribute at adoption", () => {
    listValue.innerHTML =
      `<li data-item-id="a"><span class="label">A</span></li><li class="other"></li>`;
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows("a"));
    expect(log).toEqual(["update:a@0"]);
  });

  it("I32 — removing an item that holds a part's element is refused before anything moves", () => {
    const list = new ProjectionList(listValue, options);
    list.reconcile(rows("a", "b"));
    listValue.children[0]!.append(document.createElement("div"));
    listValue.querySelector("li > div")!.setAttribute("data-bonsai-part", "child");
    let error: unknown;
    try {
      list.reconcile(rows("b", "c"));
    } catch (caught) {
      error = caught;
    }
    expect((error as BonsaiError).code).toBe("ATTRIBUTED_CONTENT");
    expect(keys(listValue)).toEqual(["a", "b"]);
  });
});
