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
import { html, load, mount, mutations } from "../../helpers/pug";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("if / else if / else — conditional zones (ProjectionSwitch)", () => {
  const source = `//- @data { n: number; label: string }
div
  if n > 10
    strong big #{label}
  else if n > 0
    | small #{label}
    em !
  else
    i none
  span.after= label`;

  it("creates the active branch between markers", () => {
    const mounted = mount(load(source), { n: 5, label: "x" });
    expect(mounted.container.innerHTML).toBe(
      "<div><!--bonsai-if:1-->small x<em>!</em><!--/bonsai-if--><span class=\"after\">x</span></div>"
    );
  });

  it("switches branches, projects the kept branch, and keeps locating what follows", () => {
    const mounted = mount(load(source), { n: 5, label: "x" });
    const div = mounted.container.firstElementChild!;
    mounted.project({ n: 6, label: "y" });
    expect(html(div)).toBe("small y<em>!</em><span class=\"after\">y</span>");
    mounted.project({ n: 50, label: "z" });
    expect(html(div)).toBe("<strong>big z</strong><span class=\"after\">z</span>");
    mounted.project({ n: 0, label: "w" });
    expect(html(div)).toBe("<i>none</i><span class=\"after\">w</span>");
    mounted.project({ n: 20, label: "v" });
    expect(html(div)).toBe("<strong>big v</strong><span class=\"after\">v</span>");
  });

  it("keeping the branch and the data produces no mutation", () => {
    const mounted = mount(load(source), { n: 50, label: "x" });
    expect(mutations(mounted.container, () => mounted.project({ n: 60, label: "x" }))).toEqual([]);
  });

  it("an if without else renders nothing when its test fails; unless negates", () => {
    const template = load<{ on: boolean }>(`//- @data { on: boolean }
if on
  b on
unless on
  i off
p end`);
    const mounted = mount(template, { on: false });
    expect(html(mounted.container)).toBe("<i>off</i><p>end</p>");
    mounted.project({ on: true });
    expect(html(mounted.container)).toBe("<b>on</b><p>end</p>");
  });

  it("nested and sibling zones at the same level", () => {
    const template = load<{ a: boolean; b: boolean }>(`//- @data { a: boolean; b: boolean }
if a
  if b
    | ab
  else
    | a
  | ;
if b
  | b`);
    const mounted = mount(template, { a: true, b: true });
    expect(html(mounted.container)).toBe("ab;b");
    mounted.project({ a: true, b: false });
    expect(html(mounted.container)).toBe("a;");
    mounted.project({ a: false, b: true });
    expect(html(mounted.container)).toBe("b");
    mounted.project({ a: true, b: true });
    expect(html(mounted.container)).toBe("ab;b");
  });

  it("a zone inside a list item follows its item", () => {
    const template = load<{ xs: { id: number; done: boolean }[] }>(
      `//- @data { xs: { id: number; done: boolean }[] }
ul
  each x in xs
    li(data-item-id=x.id)
      if x.done
        s= x.id
      else
        b= x.id`
    );
    const mounted = mount(template, { xs: [{ id: 1, done: false }, { id: 2, done: true }] });
    expect(html(mounted.container)).toBe(
      "<ul><li data-item-id=\"1\"><b>1</b></li><li data-item-id=\"2\"><s>2</s></li></ul>"
    );
    mounted.project({ xs: [{ id: 2, done: false }, { id: 1, done: true }] });
    expect(html(mounted.container)).toBe(
      "<ul><li data-item-id=\"2\"><b>2</b></li><li data-item-id=\"1\"><s>1</s></li></ul>"
    );
  });

  it("a list inside a branch is set up when the branch appears", () => {
    const template = load<{ xs: { id: number }[] }>(`//- @data { xs: { id: number }[] }
if xs.length
  ol
    each x in xs
      li(data-item-id=x.id)= x.id
else
  p empty`);
    const mounted = mount(template, { xs: [] });
    expect(html(mounted.container)).toBe("<p>empty</p>");
    mounted.project({ xs: [{ id: 1 }] });
    expect(html(mounted.container)).toBe("<ol><li data-item-id=\"1\">1</li></ol>");
    const item = mounted.container.querySelector("li");
    mounted.project({ xs: [{ id: 1 }, { id: 2 }] });
    expect(mounted.container.querySelector("li")).toBe(item);
    expect(mounted.container.querySelectorAll("li")).toHaveLength(2);
  });
});
