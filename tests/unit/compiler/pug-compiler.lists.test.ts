/**
 * Test — Pug compiler: behaviour of the generated templates
 * (strate 1c, lot 4, ADR-22, 5-rendu §4, §8, §11.4)
 *
 * Each template is compiled, transpiled and run in jsdom the way a View runs
 * it: `create()` then `setup()` at creation, `project()` at each re-run.
 * Projection is surgical: unchanged data produce no mutation, kept nodes keep
 * their identity.
 *
 * @jest-environment jsdom
 */

import { beforeEach, describe, expect, it } from "@jest/globals";
import { load, mount, mutations } from "../../helpers/pug";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("each — keyed lists (ProjectionList)", () => {
  type TItem = { id: string; label: string };
  const source = `//- @data { items: readonly { id: string; label: string }[]; unit: string }
ul.list
  each item, i in items
    li(data-item-id=item.id data-pos=i)
      span.label= item.label
      span.unit= unit`;
  const data = (ids: string, unit = "€") => ({
    items: ids.split("").map((id): TItem => ({ id, label: id.toUpperCase() })),
    unit
  });
  const listItems = (element: Element) => Array.from(element.querySelectorAll("li"));

  it("creates one keyed element per item", () => {
    const mounted = mount(load(source), data("abc"));
    expect(listItems(mounted.container).map((item) => item.getAttribute("data-item-id"))).toEqual([
      "a",
      "b",
      "c"
    ]);
    expect(listItems(mounted.container).map((item) => item.textContent)).toEqual([
      "A€",
      "B€",
      "C€"
    ]);
  });

  it("reorders, inserts and removes while keeping the elements of kept items", () => {
    const mounted = mount(load(source), data("abc"));
    const [first, , third] = listItems(mounted.container);
    mounted.project(data("cxa"));
    const after = listItems(mounted.container);
    expect(after.map((item) => item.getAttribute("data-item-id"))).toEqual(["c", "x", "a"]);
    expect(after[0]).toBe(third);
    expect(after[2]).toBe(first);
    expect(after.map((item) => item.getAttribute("data-pos"))).toEqual(["0", "1", "2"]);
    expect(after[1]!.textContent).toBe("X€");
  });

  it("re-projects items when the enclosing scope changes", () => {
    const mounted = mount(load(source), data("ab"));
    mounted.project(data("ab", "$"));
    expect(listItems(mounted.container).map((item) => item.textContent)).toEqual(["A$", "B$"]);
  });

  it("an unchanged list produces no mutation", () => {
    const mounted = mount(load(source), data("abc"));
    expect(mutations(mounted.container, () => mounted.project(data("abc")))).toEqual([]);
  });

  it("a list may be the whole template", () => {
    const template = load<{ xs: { k: number }[] }>(`//- @data { xs: { k: number }[] }
each x in xs
  i(data-key=x.k)= x.k`);
    const mounted = mount(template, { xs: [{ k: 1 }, { k: 2 }] });
    expect(mounted.container.innerHTML).toBe("<i data-key=\"1\">1</i><i data-key=\"2\">2</i>");
    mounted.project({ xs: [{ k: 2 }, { k: 3 }] });
    expect(mounted.container.innerHTML).toBe("<i data-key=\"2\">2</i><i data-key=\"3\">3</i>");
  });

  it("nested lists reconcile at each level, the inner one reading the outer item", () => {
    type TCat = { id: string; products: { id: number; name: string }[] };
    const template = load<{ cats: TCat[] }>(
      `//- @data { cats: { id: string; products: { id: number; name: string }[] }[] }
each cat in cats
  section(data-item-id=cat.id)
    ul
      each p in cat.products
        li(data-item-id=p.id) #{cat.id}/#{p.name}`
    );
    const mounted = mount(template, {
      cats: [{ id: "c1", products: [{ id: 1, name: "a" }, { id: 2, name: "b" }] }, {
        id: "c2",
        products: []
      }]
    });
    expect(mounted.container.textContent).toBe("c1/ac1/b");
    const secondItem = mounted.container.querySelector("li[data-item-id='2']");
    mounted.project({
      cats: [{ id: "c2", products: [{ id: 9, name: "z" }] }, {
        id: "c1",
        products: [{ id: 2, name: "B" }]
      }]
    });
    expect(mounted.container.textContent).toBe("c2/zc1/B");
    expect(mounted.container.querySelector("li[data-item-id='2']")).toBe(secondItem);
  });

  it("a duplicate key is an error of the projection", () => {
    const mounted = mount(load(source), data("ab"));
    expect(() => mounted.project(data("aa"))).toThrow(/duplicate key "a"/);
  });
});
