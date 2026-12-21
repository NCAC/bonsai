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

describe("Static content", () => {
  it("builds tags, classes, id, static attributes and text", () => {
    const template = load(`
.Card#main(role="note" data-n=3 hidden)
  h2.Card-title.is Hello & welcome
  p
    | first
    | second
  input(type="checkbox" checked=true disabled=false)
  br`);
    const { container, nodes } = mount(template, undefined);
    expect(container.innerHTML).toBe(
      "<div class=\"Card\" id=\"main\" role=\"note\" data-n=\"3\" hidden=\"\"><h2 class=\"Card-title is\">Hello &amp; welcome</h2>" +
        "<p>first\nsecond</p><input type=\"checkbox\" checked=\"\"><br></div>"
    );
    expect(nodes).toEqual({});
  });

  it("decodes HTML entities of text into characters", () => {
    const template = load(`p a &lt;b&gt; &amp; &#233;&#x41;&nbsp;`);
    expect(mount(template, undefined).container.textContent).toBe("a <b> & éA ");
  });

  it("ignores comments, buffered or not", () => {
    const template = load(`// shown in Pug, not here\n//- hidden\np x`);
    expect(mount(template, undefined).container.innerHTML).toBe("<p>x</p>");
  });
});

describe("Text and attributes", () => {
  const source = `//- @data { name: string; count: number; state: string | null; flag: boolean }
p.greeting(data-state=state title=name aria-hidden=flag) Hello #{name}, you have #{count} items
span= count * 2`;
  type TData = { name: string; count: number; state: string | null; flag: boolean };

  it("create sets the values; nullish renders as empty text", () => {
    const template = load<TData>(source);
    const { container } = mount(template, { name: "Ana", count: 2, state: "open", flag: true });
    expect(container.innerHTML).toBe(
      "<p class=\"greeting\" data-state=\"open\" title=\"Ana\" aria-hidden=\"\">Hello Ana, you have 2 items</p><span>4</span>"
    );
  });

  it("project mutates only what changed, nothing when the data are equal", () => {
    const template = load<TData>(source);
    const mounted = mount(template, { name: "Ana", count: 2, state: "open", flag: true });
    const element = mounted.container.querySelector("p")!;
    expect(
      mutations(
        mounted.container,
        () => mounted.project({ name: "Ana", count: 2, state: "open", flag: true })
      )
    ).toEqual([]);

    const records = mutations(
      mounted.container,
      () => mounted.project({ name: "Ana", count: 3, state: null, flag: false })
    );
    expect(mounted.container.querySelector("p")).toBe(element);
    expect(element.outerHTML).toBe(
      "<p class=\"greeting\" title=\"Ana\">Hello Ana, you have 3 items</p>"
    );
    expect(mounted.container.querySelector("span")!.textContent).toBe("6");
    expect(records.map((record) => record.attributeName ?? record.type).sort()).toEqual([
      "aria-hidden",
      "childList",
      "childList",
      "data-state"
    ]);

    mounted.project({ name: "Bo", count: 3, state: "closed", flag: false });
    expect(element.getAttribute("data-state")).toBe("closed");
    expect(element.getAttribute("title")).toBe("Bo");
  });

  it("mixed content: each text run is one located text node", () => {
    const template = load<{ who: string; n: number }>(`//- @data { who: string; n: number }
p Hi #{who}, #[b bold #{n}] and #{n} more
  em !`);
    const mounted = mount(template, { who: "A", n: 1 });
    expect(mounted.container.innerHTML).toBe("<p>Hi A, <b>bold 1</b> and 1 more<em>!</em></p>");
    const before = Array.from(mounted.container.querySelector("p")!.childNodes);
    mounted.project({ who: "B", n: 2 });
    expect(mounted.container.innerHTML).toBe("<p>Hi B, <b>bold 2</b> and 2 more<em>!</em></p>");
    expect(Array.from(mounted.container.querySelector("p")!.childNodes)).toEqual(before);
  });

  it("globals are not data fields; arrow parameters are local", () => {
    const template = load<{ xs: number[] }>(`//- @data { xs: number[] }
p= Math.max(...xs.map((x) => x * 2)) + " " + JSON.stringify({ xs })`);
    expect(mount(template, { xs: [1, 3] }).container.textContent).toBe("6 {\"xs\":[1,3]}");
  });
});
