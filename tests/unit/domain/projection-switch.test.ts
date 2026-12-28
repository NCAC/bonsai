/**
 * Test — ProjectionSwitch, conditional zone of a template
 * (strate 1c, lot 4, ADR-22, 5-rendu §8.4)
 *
 * @jest-environment jsdom
 */

import { BonsaiError } from "@bonsai/error";
import { ProjectionSwitch } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";

type TNodes = { element: Element } | undefined;

const log: string[] = [];
const create = (branch: number): Node | null => {
  log.push(`create:${branch}`);
  if (branch < 0) return null;
  const element = document.createElement("b");
  element.textContent = `branch ${branch}`;
  return element;
};
const setup = (branch: number, first: ChildNode | null): TNodes => {
  log.push(`setup:${branch}:${first === null ? "null" : first.nodeName}`);
  return first === null ? undefined : { element: first as Element };
};

let host: HTMLElement;

const zone = (branch: number): ProjectionSwitch<TNodes> => {
  host.append(ProjectionSwitch.create(branch, create(branch)), document.createElement("hr"));
  return new ProjectionSwitch<TNodes>(host.firstChild, setup);
};

describe("ProjectionSwitch (ADR-22)", () => {
  beforeEach(() => {
    document.body.innerHTML = `<div></div>`;
    host = document.querySelector("div")!;
    log.length = 0;
  });

  it("create() encloses the branch between markers naming it", () => {
    host.append(ProjectionSwitch.create(2, create(2)));
    expect(host.innerHTML).toBe("<!--bonsai-if:2--><b>branch 2</b><!--/bonsai-if-->");
    host.replaceChildren(ProjectionSwitch.create(-1, null));
    expect(host.innerHTML).toBe("<!--bonsai-if:-1--><!--/bonsai-if-->");
  });

  it("adopts the markers and the active branch without touching them", () => {
    const projectionSwitch = zone(1);
    expect(projectionSwitch.branch).toBe(1);
    expect(projectionSwitch.nodes).toEqual({ element: host.querySelector("b") });
    expect(projectionSwitch.end.nextSibling!.nodeName).toBe("HR");
    expect(log).toEqual(["create:1", "setup:1:B"]);
  });

  it("the same branch returns its nodes, untouched", () => {
    const projectionSwitch = zone(0);
    const element = host.querySelector("b");
    log.length = 0;
    expect(projectionSwitch.project(
      0,
      create,
      setup
    )).toEqual({ element });
    expect(log).toEqual([]);
  });

  it("another branch replaces the content, renames the marker, locates the new nodes", () => {
    const projectionSwitch = zone(0);
    log.length = 0;
    const nodes = projectionSwitch.project(
      3,
      create,
      setup
    );
    expect(host.innerHTML).toBe("<!--bonsai-if:3--><b>branch 3</b><!--/bonsai-if--><hr>");
    expect(nodes).toEqual({ element: host.querySelector("b") });
    expect(projectionSwitch.branch).toBe(3);
    expect(log).toEqual(["create:3", "setup:3:B"]);
    projectionSwitch.project(
      -1,
      create,
      setup
    );
    expect(host.innerHTML).toBe("<!--bonsai-if:-1--><!--/bonsai-if--><hr>");
    expect(projectionSwitch.nodes).toBeUndefined();
    projectionSwitch.project(
      1,
      create,
      setup
    );
    expect(host.innerHTML).toBe("<!--bonsai-if:1--><b>branch 1</b><!--/bonsai-if--><hr>");
  });

  it("skips the zones nested at the same level to find its end marker", () => {
    host.innerHTML =
      "<!--bonsai-if:0--><!--bonsai-if:0-->x<!--/bonsai-if--><!-- other --><!--/bonsai-if-->y";
    const projectionSwitch = new ProjectionSwitch<TNodes>(host.firstChild, () => undefined);
    expect(projectionSwitch.end.nextSibling!.textContent).toBe("y");
    projectionSwitch.project(
      -1,
      create,
      setup
    );
    expect(host.innerHTML).toBe("<!--bonsai-if:-1--><!--/bonsai-if-->y");
  });

  it.each([
    ["no node", null],
    ["an element", "<b></b>"],
    ["another comment", "<!-- x -->"],
    ["a start marker without end", "<!--bonsai-if:0--><b></b>"]
  ])("TEMPLATE_MISMATCH — %s where a zone is expected", (_label, markup) => {
    if (markup !== null) host.innerHTML = markup;
    let error: unknown;
    try {
      new ProjectionSwitch<TNodes>(host.firstChild, setup);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(BonsaiError);
    expect((error as BonsaiError).code).toBe("TEMPLATE_MISMATCH");
  });

  it("I32 — a branch switch that would take away a part's element is refused, and the zone stays intact", () => {
    const projectionSwitch = zone(1);
    // The active branch holds the element of an attributed part (a child View in a slot).
    host.querySelector("b")!.append(document.createElement("div"));
    host.querySelector("b > div")!.setAttribute("data-bonsai-part", "child");
    const before = host.innerHTML;
    let error: unknown;
    try {
      projectionSwitch.project(
        2,
        create,
        setup
      );
    } catch (caught) {
      error = caught;
    }
    expect((error as BonsaiError).code).toBe("ATTRIBUTED_CONTENT");
    expect(host.innerHTML).toBe(before);
    expect(projectionSwitch.branch).toBe(1);
  });
});
