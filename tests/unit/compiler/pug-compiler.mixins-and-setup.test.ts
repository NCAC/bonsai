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
import { compilePug } from "@tools/pug-compiler/src/pug-compiler.compile";
import { compile, load, mount, mutations } from "../../helpers/pug";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("Mixins — inlined at compile time", () => {
  it("parameters are evaluated in the caller's scope, block in the caller's", () => {
    type TData = { items: { id: number; price: number }[]; currency: string };
    const template = load<TData>(
      `//- @data { items: { id: number; price: number }[]; currency: string }
mixin price(amount, unit)
  span.price #{amount.toFixed(2)} #{unit}
  block

mixin row(it)
  li(data-item-id=it.id)
    +price(it.price, currency)
      small= it.id

ul
  each item in items
    +row(item)`
    );
    const mounted = mount(template, {
      items: [{ id: 1, price: 2 }, { id: 2, price: 3.5 }],
      currency: "€"
    });
    expect(mounted.container.innerHTML).toBe(
      "<ul><li data-item-id=\"1\"><span class=\"price\">2.00 €</span><small>1</small></li>" +
        "<li data-item-id=\"2\"><span class=\"price\">3.50 €</span><small>2</small></li></ul>"
    );
    mounted.project({ items: [{ id: 2, price: 4 }], currency: "$" });
    expect(mounted.container.innerHTML).toBe(
      "<ul><li data-item-id=\"2\"><span class=\"price\">4.00 $</span><small>2</small></li></ul>"
    );
  });

  it("a variable of the caller shadowed by a parameter stays distinct", () => {
    const template = load<{ x: string }>(`//- @data { x: string }
mixin m(x)
  b= x
  block
+m("inner")
  i= x`);
    expect(mount(template, { x: "outer" }).container.innerHTML).toBe("<b>inner</b><i>outer</i>");
  });

  it("a missing argument is undefined; a mixin without block ignores the caller's", () => {
    const template = load(`mixin m(a, b)
  b= b === undefined ? "none" : b
+m(1)`);
    expect(mount(template, undefined).container.innerHTML).toBe("<b>none</b>");
  });
});

describe("Setup on an existing DOM", () => {
  it("setup locates the nodes of a DOM built by create without changing it", () => {
    const template = load<{ a: string; xs: { id: number }[] }>(
      `//- @data { a: string; xs: { id: number }[] }
p= a
if a
  b= a
ul
  each x in xs
    li(data-item-id=x.id)= x.id`
    );
    const container = document.createElement("div");
    container.append(template.create({ a: "1", xs: [{ id: 1 }] }));
    const before = container.innerHTML;
    const records = mutations(container, () => {
      const nodes = template.setup(container);
      template.project(nodes, { a: "1", xs: [{ id: 1 }] });
    });
    expect(records).toEqual([]);
    expect(container.innerHTML).toBe(before);
  });

  it("a DOM that does not match the template is an error", () => {
    const template = load<{ a: boolean }>(`//- @data { a: boolean }
if a
  b x`);
    const container = document.createElement("div");
    container.innerHTML = "<b>x</b>";
    expect(() => template.setup(container)).toThrow(/does not match the template/);
  });
});

describe("Generated module", () => {
  it("exports the template under a name derived from the file, and its data type", () => {
    const code = compile(`//- @data { a: string }\np= a`, "src/cart-items.template.pug");
    expect(code).toContain(
      "export const CartItemsTemplate: TProjectionTemplate<TData, ReturnType<typeof $s0>>"
    );
    expect(code).toContain("export type TCartItemsTemplateData = { a: string };");
    expect(code).toContain("from \"@bonsai/view\"");
  });

  it("a multi-line @data block comment declares the type", () => {
    const code = compile(`//- @data
  {
    a: string
  }
p= a`);
    expect(code).toMatch(/export type TTestTemplateData = \{\s*a: string\s*\};/);
  });

  it("//- @runtime names the module the template imports, whatever the command line", () => {
    const declared = `//- @runtime @bonsai/core\np x`;
    expect(compile(declared)).toContain("from \"@bonsai/core\"");
    expect(compilePug(declared, { filename: "test.template.pug", runtime: "./other" })).toContain(
      "from \"@bonsai/core\""
    );
    // Without the pragma, the command line chooses; without either, @bonsai/view.
    expect(compilePug(`p x`, { filename: "test.template.pug", runtime: "./other" })).toContain(
      "from \"./other\""
    );
  });

  it("a static template has undefined data", () => {
    expect(compile(`p x`)).toContain("export type TTestTemplateData = undefined;");
  });
});
