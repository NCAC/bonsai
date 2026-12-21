/**
 * Test — template bindings of a View (strate 1c, lot 2, ADR-26)
 *
 * A binding declares the Query that feeds a zone and the Events that re-run
 * it. The framework projects it when the View is created, then after each
 * Event of its `on`, in one pass, skipping a shallow-equal output.
 *
 * @jest-environment jsdom
 */

import { BonsaiError } from "@bonsai/error";
import { type TViewTemplates, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import {
  calls,
  counts,
  FooterTemplate,
  ListView,
  mount,
  seen,
  startupError,
  TContract,
  templates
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

  describe("O2 — checks when the View is described", () => {
    const refused = (declared: unknown, template?: string): BonsaiError | undefined => {
      class Bad extends ListView {
        override get template() {
          return template ?? super.template;
        }
        override get templates() {
          return declared as TViewTemplates<TContract>;
        }
      }
      return startupError(() => mount(Bad));
    };

    it.each([
      ["UNKNOWN_TEMPLATE_KEY", { nope: { template: FooterTemplate } }],
      ["MISSING_TEMPLATE", { footer: {} }],
      ["MISSING_QUERY", { footer: { template: FooterTemplate, on: ["list:added"] } }],
      ["UNDECLARED_QUERY", {
        footer: { template: FooterTemplate, query: "list:other", on: ["list:added"] }
      }],
      ["UNDECLARED_QUERY", {
        footer: { template: FooterTemplate, query: "shop:items", on: ["list:added"] }
      }],
      ["MISSING_ON", { footer: { template: FooterTemplate, query: "list:items", on: [] } }],
      ["MISSING_ON", { footer: { template: FooterTemplate, query: "list:items" } }],
      ["UNDECLARED_LISTEN", {
        footer: { template: FooterTemplate, query: "list:items", on: ["list:removed"] }
      }],
      ["MALFORMED_KEY", {
        footer: { template: FooterTemplate, query: "items", on: ["list:added"] }
      }],
      ["ROOT_TEMPLATE_EXCLUSIVE", {
        root: { template: FooterTemplate },
        footer: { template: FooterTemplate }
      }]
    ])("%s", (code, declared) => {
      const error = refused(declared);
      expect(error).toBeInstanceOf(BonsaiError);
      expect(error!.code).toBe(code);
    });

    it("ROOT_TEMPLATE_EXCLUSIVE — templates.root with an initial `template`", () => {
      expect(refused({ root: { template: FooterTemplate } })!.code).toBe("ROOT_TEMPLATE_EXCLUSIVE");
    });

    it("I82 — an Event neither handled nor cited in an `on` still requires its handler", () => {
      const error = refused({ items: templates.items, footer: templates.footer }); // "renamed" is no longer cited
      expect(error!.code).toBe("MISSING_HANDLER");
      expect(error!.message).toContain("onListRenamedEvent");
    });
  });
});
