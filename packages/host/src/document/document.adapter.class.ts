import { BonsaiError } from "@bonsai/error";
import type { TAdapterToken } from "@bonsai/kernel";
import { builtin } from "../adapter/adapter.builtin";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import type { TAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification, operation } from "../adapter/adapter.description";
import type { TAdapterDescription, TAdapterReaction } from "../adapter/adapter.description.types";
import type {
  TDocumentChannel,
  TDocumentObservation,
  TDocumentOperation,
  TDocumentParams,
  TDocumentReading
} from "./document.channel.types";
import type { TDocumentProjections, TDocumentProjector } from "./document.projections.types";
import { matchShortcut, parseShortcuts } from "./document.shortcuts";

/**
 * DocumentAdapter — the adapter of the document outside the body (sheet
 * « document », ADR-37): title, metadata of the head, attributes of the root
 * element (`lang`, `dir`…), and the global shortcuts of D10.
 *
 * An adapter of the user interface, one per host (B.2): only components of
 * the user interface address it or receive its Events (A4.b). It receives the
 * Events of the domain to project them (A4.d): a subclass declares them by
 * the extension point `projections`.
 *
 *   - Commands `document:setTitle|setMeta|setRootAttribute|refresh`, engaged after validation.
 *   - Queries `document:title|meta|rootAttribute`, on the integrated observation only.
 *   - Events `document:shortcut|projectionResult|refreshed|failed`.
 *
 * A declared shortcut pressed anywhere in the document is admitted here as an
 * independent fact; any other key press stays a fact of the part where it
 * occurs. Fullscreen is out of strate 3b (ADR-37).
 */

type TDocumentReaction = TAdapterReaction<
  "interface",
  TDocumentChannel,
  TDocumentObservation,
  TAdapterDependencies
>;

const frozenRecord = (entries: Iterable<[string, string]>): Readonly<Record<string, string>> =>
  Object.freeze(Object.fromEntries(entries));

/** A name of meta or attribute: refused empty, so that nothing is written by mistake. */
const named = <TPayload extends { readonly name: string }>(payload: TPayload): TPayload => {
  if (typeof payload.name !== "string" || payload.name.trim() === "") {
    throw new Error("a metadata or an attribute of the document needs a name");
  }
  return payload;
};

export class DocumentAdapter extends Adapter<
  "interface",
  TDocumentChannel,
  TDocumentObservation,
  TDocumentReading,
  TAdapterDependencies,
  TDocumentParams
> {
  static override readonly category = "document";
  static override readonly part = "interface";
  static override readonly perHost = true;
  static override readonly channel: TAdapterToken<TDocumentChannel, "document", "interface"> =
    Object
      .freeze({
        namespace: "document",
        part: "interface"
      });

  /** Derived from the projections: a subclass declares them there, never here (B.4). */
  get dependencies(): TAdapterDependencies {
    return this.projections.dependencies as TAdapterDependencies;
  }

  /**
   * The only extension point (A4.d, B.5): the Events of the domain the
   * document projects, with the Channels they need. None by default.
   *
   * ```ts
   * class ShopDocument extends DocumentAdapter {
   *   protected override get projections() {
   *     return documentProjections({
   *       dependencies: { listens: [CartFeature.channel], queries: [CartFeature.channel] },
   *       on: {
   *         cart: {
   *           itemAdded: (_item, document) =>
   *             document.setTitle(`(${document.query(CartFeature.channel, "count", null)}) Mon panier`)
   *         }
   *       }
   *     });
   *   }
   * }
   * ```
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  protected get projections(): TDocumentProjections<any> {
    return { dependencies: {}, on: {} };
  }

  protected describe(
    host: TAdapterHost<TDocumentParams>
  ): TAdapterDescription<
    "interface",
    TDocumentChannel,
    TDocumentObservation,
    TAdapterDependencies,
    TDocumentReading,
    "keydown"
  > {
    const { window, document } = host;
    const shortcuts = parseShortcuts(
      host.params.shortcuts ?? {},
      /Mac|iPhone|iPad/.test(window.navigator.platform)
    );
    const read = (): TDocumentReading =>
      Object.freeze({
        title: document.title,
        metas: frozenRecord(
          Array.from(document.head.querySelectorAll<HTMLMetaElement>("meta[name]")).map((
            meta
          ) => [meta.name, meta.content])
        ),
        rootAttributes: frozenRecord(
          Array.from(document.documentElement.attributes).map((
            attribute
          ) => [attribute.name, attribute.value])
        )
      });
    const projected = (
      reaction: TDocumentReaction,
      operation: TDocumentOperation,
      name: string | null,
      value: string | null,
      observation: TDocumentObservation
    ): void => {
      reaction.observe(observation);
      reaction.emit("projectionResult", { operation, name, value });
    };
    const withEntry = (
      record: Readonly<Record<string, string>>,
      name: string,
      value: string | null
    ): Readonly<Record<string, string>> => {
      const next: Record<string, string> = { ...record };
      if (value === null) delete next[name];
      else next[name] = value;
      return Object.freeze(next);
    };

    // The projections declared by the application, as treatments of the Events listened to.
    const { on, dependencies, shortcuts: relays = {}, started } = this.projections;
    for (const name of Object.keys(relays)) {
      if (!shortcuts.some((shortcut) => shortcut.name === name)) {
        throw new BonsaiError(
          "UNDECLARED_SHORTCUT",
          `${this.constructor.name} relays the shortcut "${name}", which its parameters do not declare`
        );
      }
    }
    const listened = new Set(
      (dependencies.listens ?? []).map((token: { namespace: string }) => token.namespace)
    );
    const projectorOf = (
      reaction: TDocumentReaction
    ): TDocumentProjector<TAdapterDependencies> => ({
      get observation() {
        return reaction.observation;
      },
      setTitle: (title) => reaction.perform("setTitle", { title }),
      setMeta: (name, content) => reaction.perform("setMeta", { name, content }),
      setRootAttribute: (name, value) => reaction.perform("setRootAttribute", { name, value }),
      query: reaction.query
    });
    const listen: Record<
      string,
      Record<string, (payload: unknown, reaction: TDocumentReaction) => void>
    > = {};
    for (
      const [namespace, events] of Object.entries(on as Record<string, Record<string, unknown>>)
    ) {
      if (!listened.has(namespace)) {
        throw new BonsaiError(
          "UNDECLARED_DEPENDENCY",
          `${this.constructor.name} projects Events of "${namespace}" without listening to it: ` +
            `add its token to projections.dependencies.listens (D16).`
        );
      }
      listen[namespace] = {};
      for (const [event, project] of Object.entries(events)) {
        listen[namespace]![event] = (payload, reaction) =>
          (project as (
            payload: unknown,
            document: TDocumentProjector<TAdapterDependencies>
          ) => void)(
            payload,
            projectorOf(reaction)
          );
      }
    }

    return {
      read,
      initial: (reading) => Object.freeze({ ...reading, shortcut: null }),
      ...(started === undefined
        ? {}
        : { started: (reaction: TDocumentReaction) => started(projectorOf(reaction)) }),
      refresh: {
        react: (reading, reaction) =>
          reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
        refreshed: (reading) => reading
      },
      events: { shortcut: true, projectionResult: true },
      notifications: {
        // A declared shortcut: no operation produces it, so it is an independent fact (C.4, D10).
        keydown: notification<TDocumentReaction, string>({
          target: "document",
          type: "keydown",
          origin: "closed-world",
          admits: (event) => matchShortcut(shortcuts, event) !== undefined,
          capture: (event) => {
            const shortcut = matchShortcut(shortcuts, event)!;
            if (shortcut.cancelDefault) event.preventDefault(); // declared, as for a View (D20)
            return shortcut.name;
          },
          react: (
            name,
            reaction,
            classification
          ) => {
            const sequence = (reaction.observation.shortcut?.sequence ?? 0) + 1;
            reaction.observe(
              Object.freeze({
                ...reaction.observation,
                shortcut: Object.freeze({ name, sequence })
              })
            );
            reaction.emit("shortcut", { name, sequence, classification });
            // Relayed to the domain only if the press grants the right to command (D10, D18).
            const relay =
              (relays as Record<string, ((document: unknown) => void) | undefined>)[name];
            if (relay !== undefined && reaction.mayCommand()) {
              relay({ ...projectorOf(reaction), trigger: reaction.trigger });
            }
          }
        })
      },
      operations: {
        setTitle: operation<TDocumentReaction, { readonly title: string }, string>({
          prepare: ({ title }) => ({ title: String(title) }),
          effect: ({ title }) => {
            document.title = title;
            return document.title;
          },
          react: (title, reaction) =>
            projected(
              reaction,
              "setTitle",
              null,
              title,
              Object.freeze({ ...reaction.observation, title })
            )
        }),
        setMeta: operation<
          TDocumentReaction,
          { readonly name: string; readonly content: string | null },
          { readonly name: string; readonly content: string | null }
        >({
          prepare: named,
          effect: ({ name, content }) => {
            let meta = Array.from(document.head.querySelectorAll<HTMLMetaElement>("meta[name]"))
              .find((candidate) => candidate.name === name);
            if (content === null) {
              meta?.remove();
            } else {
              if (meta === undefined) {
                meta = document.createElement("meta");
                meta.name = name;
                document.head.append(meta);
              }
              meta.content = content;
            }
            return { name, content };
          },
          react: ({ name, content }, reaction) =>
            projected(
              reaction,
              "setMeta",
              name,
              content,
              Object.freeze({
                ...reaction.observation,
                metas: withEntry(
                  reaction.observation.metas,
                  name,
                  content
                )
              })
            )
        }),
        setRootAttribute: operation<
          TDocumentReaction,
          { readonly name: string; readonly value: string | null },
          { readonly name: string; readonly value: string | null }
        >({
          prepare: named,
          effect: ({ name, value }) => {
            if (value === null) document.documentElement.removeAttribute(name);
            else document.documentElement.setAttribute(name, value);
            return { name, value };
          },
          react: ({ name, value }, reaction) =>
            projected(
              reaction,
              "setRootAttribute",
              name,
              value,
              Object.freeze({
                ...reaction.observation,
                rootAttributes: withEntry(
                  reaction.observation.rootAttributes,
                  name,
                  value
                )
              })
            )
        })
      },
      queries: {
        title: (observation) => observation.title,
        meta: (observation, { name }) => observation.metas[name] ?? null,
        rootAttribute: (observation, { name }) => observation.rootAttributes[name] ?? null
      },
      listen: listen as never
    };
  }
}

/** Declares the projections of a document, with their types inferred (ADR-37). */
export function documentProjections<
  const TDependencies extends TDocumentProjections["dependencies"]
>(
  projections: TDocumentProjections<TDependencies>
): TDocumentProjections<TDependencies> {
  return projections;
}

builtin(DocumentAdapter);
