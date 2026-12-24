/** Fixtures shared by the tests of tests/unit/kernel/host/. */
import {
  Root,
  type TComponentDeclaration,
  type TComponentHandle,
  type TResourceHandle
} from "@bonsai/kernel";
import { describe } from "@jest/globals";

export const click = { kind: "independent" } as const;

export function parts(selector = "#app"): string {
  const describe = (element: Element): string => {
    const children = Array.from(element.children).map(describe).join("");
    const text = element.children.length === 0 ? element.textContent ?? "" : "";
    return `<${element.getAttribute("data-bonsai-part") ?? element.id}${
      text ? `:${text}` : ""
    }>${children}`;
  };
  return describe(document.querySelector(selector)!);
}
export function setup() {
  const reports: Record<string, unknown[]> = {};
  const seenDuringInit: number[] = [];
  const handles: { composer?: TComponentHandle; viewA?: TComponentHandle } = {};
  let slot!: TResourceHandle;

  const view = (
    name: string,
    text: string,
    failing = false
  ): TComponentDeclaration => ({
    name,
    entity: { name, initial: { label: text } },
    channel: {
      namespace: name,
      queries: { label: (_payload, context) => context.state<{ label: string }>().label }
    },
    init: (context) => {
      seenDuringInit.push(document.querySelectorAll("[data-bonsai-part]").length);
      const part = context.resolve(context.designation()!);
      context.project(
        part,
        "render",
        (element) => {
          element.textContent = text;
        }
      );
    },
    locals: {
      rename: (payload, context) => {
        context.mutate<{ label: string }>((draft) => {
          draft.label = payload as string;
        });
        const part = context.resolve(context.designation()!);
        context.project(
          part,
          "render",
          (element) => {
            if (failing) throw new Error("host refused the write");
            element.textContent = payload as string;
          }
        );
      },
      $effects: (report) => {
        (reports[name] ??= []).push(report);
      }
    }
  });

  const root = new Root({ causalBound: 20, document });
  let reader!: TComponentHandle;
  root.start((context) => {
    context.create({
      name: "foundation",
      init: (foundationContext) => {
        const body = foundationContext.admitDistributable("#app");
        handles.composer = foundationContext.create({
          name: "composer",
          init: (composerContext) => {
            slot = composerContext.resolve(composerContext.designation()!);
            handles.viewA = composerContext.create(
              view(
                "viewA",
                "A",
                true
              ),
              { part: { resource: slot, portion: "a" } }
            );
            composerContext.create(view("viewB", "B"), { part: { resource: slot, portion: "b" } });
          },
          locals: {
            swap: (_payload, context) => {
              context.destroy(handles.viewA!);
              handles.viewA = context.create(view("viewA2", "A2"), {
                part: { resource: slot, portion: "a", before: "b" }
              });
            },
            swapThenFail: (_payload, context) => {
              context.destroy(handles.viewA!);
              context.create(view("viewX", "X"), { part: { resource: slot, portion: "x" } });
              throw new Error("cancel");
            },
            $effects: (report) => {
              (reports.composer ??= []).push(report);
            }
          }
        }, { part: { resource: body, portion: "main" } });
      }
    });
    reader = context.create({
      name: "reader",
      queriedNamespaces: ["viewA"],
      locals: {
        read: (payload, context) => {
          (reports.read ??= []).push(context.query(payload as string, "label"));
        }
      }
    });
  });
  return { root, reports, seenDuringInit, handles, reader };
}
/** Outcomes of every engagement of the trace, as "label:outcome", in trace order. */
export function outcomes(root: Root): string[] {
  return root.trace.flatMap((
    entry
  ) => (entry.type === "effects"
    ? entry.report.map((line) => `${line.label}:${line.outcome}`)
    : [])
  );
}
