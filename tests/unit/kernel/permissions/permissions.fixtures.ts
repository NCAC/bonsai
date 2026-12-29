/** Fixtures shared by the tests of tests/unit/kernel/permissions/. */
import {
  Root,
  type TComponentDeclaration,
  type TComponentHandle,
  type TCorrelationToken,
  TransportError,
  type TResourceHandle
} from "@bonsai/kernel";
import { it } from "@jest/globals";

export function failures(root: Root): TransportError[] {
  return root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
    (context as { error: unknown }).error as TransportError
  );
}

/**
 * Foundation → Composer → outer View (part "outer") → inner Composer →
 * inner View (part "inner" inside the outer part). A cart Feature counts
 * the Commands it accepts and emits `added`.
 */
export function setup() {
  const log: string[] = [];
  let added = 0;
  const tokens: Record<string, TCorrelationToken> = {};
  const handles: Record<string, TComponentHandle> = {};
  const parts: Record<string, TResourceHandle> = {};

  const view = (
    name: string,
    extra: Partial<TComponentDeclaration> = {}
  ): TComponentDeclaration => ({
    name,
    queriedNamespaces: ["cart"],
    ui: true,
    dom: { click: "click" },
    listens: [{
      namespace: "cart",
      event: "added",
      handler: (_payload, context) => {
        log.push(`${name} sees added`);
        if (name === "outer") context.trigger("cart", "add"); // refused: an Event grants no right (D18)
      }
    }],
    init: (context) => {
      parts[name] = context.resolve(context.designation()!);
    },
    locals: {
      click: (_payload, context) => {
        log.push(`${name} admits click`);
        context.query("cart", "count");
        context.trigger("cart", "add");
      },
      relay: (_payload, context) => {
        context.trigger("cart", "add");
      },
      launder: (_payload, context) => {
        context.simulate(parts[name]!, "click");
      },
      arm: (_payload, context) => {
        tokens[name] = context.correlate();
      },
      result: (_payload, context) => {
        context.trigger("cart", "add");
      }
    },
    ...extra
  });

  const root = new Root({ causalBound: 30, document });
  root.start((context) => {
    context.create({
      name: "cart",
      channel: {
        namespace: "cart",
        events: ["added"],
        queries: { count: () => added },
        commands: {
          add: (_payload, context) => {
            added++;
            context.journal(() => {
              added--;
            });
            context.emit("added");
          }
        }
      }
    });
    context.create({
      name: "foundation",
      init: (foundationContext) => {
        const body = foundationContext.admitDistributable("#app");
        foundationContext.create({
          name: "composer",
          init: (composerContext) => {
            const slot = composerContext.resolve(composerContext.designation()!);
            handles.outer = composerContext.create(
              view("outer", {
                init: (outerContext) => {
                  parts.outer = outerContext.resolve(outerContext.designation()!);
                  outerContext.create({
                    name: "innerComposer",
                    init: (innerComposerContext) => {
                      const innerSlot = innerComposerContext.resolve(
                        innerComposerContext.designation()!
                      );
                      handles.inner = innerComposerContext.create(view("inner"), {
                        part: { resource: innerSlot, portion: "inner" }
                      });
                    }
                  }, { part: { resource: parts.outer, portion: "slot" } });
                }
              }),
              { part: { resource: slot, portion: "outer" } }
            );
          }
        }, { part: { resource: body, portion: "main" } });
      }
    });
  });
  const element = (portion: string) =>
    document.querySelector(`[data-bonsai-part="${portion}"]`) as HTMLElement;
  return { root, log, handles, tokens, element, count: () => added };
}
