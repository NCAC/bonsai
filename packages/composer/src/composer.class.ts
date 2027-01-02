import { BonsaiError } from "@bonsai/error";
import { mergeConsumedChannels, type TConsumedChannels } from "@bonsai/feature";
import {
  DESCRIBE,
  describeComponent,
  type TComponentDeclaration,
  type TUnitContext
} from "@bonsai/kernel";
import type {
  TComposeContext,
  TComposerContract,
  TComposerFeatures,
  TComposition,
  TViewCatalog
} from "./composer.contract.types";

type TPresent = {
  readonly handle: ReturnType<TUnitContext["create"]>;
  readonly view: string;
  readonly params: string;
  /** `root` of its entry (ADR-46): a change recreates the instance, like `params`. */
  readonly root: string | undefined;
  /** Selector of the root its View declares (ADR-46). */
  readonly declaredRoot: string | undefined;
  /** Label of the effect materializing its part, as the kernel reports it. */
  readonly materialize: string;
  /** Message of the unit that created it: its engagement report is a continuation of it. */
  readonly createdBy: string;
};

/** One line of an engagement report admitted to its owner (C.3). */
type TEffectLine = {
  readonly label: string;
  readonly outcome: "engaged" | "failed" | "not-attempted";
};

const stable = (value: unknown): string =>
  JSON.stringify(
    value ?? null,
    (_key, nested: unknown) =>
      nested !== null && typeof nested === "object" && !Array.isArray(nested)
        ? Object.fromEntries(
          Object.entries(nested as Record<string, unknown>).sort((
            [left],
            [right]
          ) => (left < right ? -1 : 1))
        )
        : nested
  );

/**
 * Composer — the pure decider of a slot (D12): from the state of the domain,
 * it resolves which Views the slot holds, under which keys and with which
 * parameters, and the kernel reconciles them by key (T3).
 */
export abstract class Composer<TContract extends TComposerContract = TComposerContract> {
  /** Features it listens to and queries (no `triggers`, D12). */
  abstract get features(): TContract["features"];

  /**
   * Adapters of the host it listens to and queries (ADR-36), same shape as
   * `features`, no `triggers` (D12). None by default.
   */
  get adapters(): TContract["adapters"] {
    return {} as TContract["adapters"];
  }

  /** Finite catalogue of the Views it can create. */
  abstract get views(): TContract["views"];

  /**
   * The single decision: the ordered composition, computed from Queries only.
   * Called by the framework, never by application code.
   */
  abstract resolve(context: TComposeContext<TContract>): TComposition<TContract>;

  /** @internal Description given to the kernel by the creator (Foundation or View). */
  [DESCRIBE](): TComponentDeclaration {
    const features = mergeConsumedChannels(
      this.features as TConsumedChannels,
      this.adapters as TConsumedChannels,
      this.constructor.name
    ) as TComposerFeatures;
    const views = this.views as TViewCatalog;
    // Views present in the slot, by key — structural bookkeeping, rolled back with the unit (G7).
    const present = new Map<string, TPresent>();

    const reconcile = (context: TUnitContext): ReadonlySet<string> => {
      const slot = context.resolve(context.designation()!);
      const composition = this.resolve({
        cause: context.cause,
        query: ((key: string, params: unknown) => {
          const separatorIndex = key.indexOf(":");
          return context.query(
            key.slice(0, separatorIndex),
            key.slice(separatorIndex + 1),
            params
          );
        }) as TComposeContext<TContract>["query"]
      });

      // One description per View to create, read once (I81): its root is checked, then it is created.
      const described = new Map<string, TComponentDeclaration>();
      const describe = (
        entry: { readonly view: string; readonly key: string }
      ): TComponentDeclaration => {
        const known = described.get(entry.key);
        if (known !== undefined) return known;
        const ViewClass = views[entry.view] as unknown as new () => object;
        const declaration = describeComponent(new ViewClass());
        described.set(entry.key, declaration);
        return declaration;
      };
      const declaredRoot = (
        entry: { readonly view: string; readonly key: string }
      ): string | undefined => {
        const current = present.get(entry.key);
        return current?.view === entry.view ? current.declaredRoot : describe(entry).root;
      };
      const keys = new Set<string>();
      for (const entry of composition) {
        if (keys.has(entry.key)) {
          throw new BonsaiError(
            "DUPLICATE_KEY",
            `duplicate key "${entry.key}" in a composition (T3)`
          );
        }
        keys.add(entry.key);
        if (views[entry.view] === undefined) {
          throw new BonsaiError(
            "UNKNOWN_VIEW",
            `View "${entry.view}" is not in the catalogue of ${this.constructor.name}`
          );
        }
      }
      checkRoots({ composition, declaredRoot, composer: this.constructor.name });

      // Destroy what disappeared or changed (T3); the previous Views stay until the unit validates.
      const kept = new Set<string>();
      for (const [key, current] of [...present]) {
        const wanted = composition.find((composed) => composed.key === key);
        if (
          wanted !== undefined && wanted.view === current.view &&
          stable(wanted.params) === current.params && wanted.root === current.root
        ) {
          kept.add(key);
          continue;
        }
        context.destroy(current.handle);
        present.delete(key);
        context.journal(() => {
          present.set(key, current);
        });
      }

      // Create what is new, placing each View before the next one that already stays (explicit order).
      composition.forEach((entry, index) => {
        if (kept.has(entry.key)) return;
        const next = composition.slice(index + 1).find((composed) => kept.has(composed.key));
        const declaration = describe(entry);
        const handle = context.create(declaration, {
          params: entry.params,
          part: {
            resource: slot,
            portion: entry.key,
            ...(next === undefined ? {} : { before: next.key }),
            ...(entry.root === undefined ? {} : { root: entry.root })
          }
        });
        const created: TPresent = {
          handle,
          view: entry.view,
          params: stable(entry.params),
          root: entry.root,
          declaredRoot: declaration.root,
          materialize: `materialize ${slot.label}/${entry.key}`,
          createdBy: context.cause.id
        };
        present.set(entry.key, created);
        context.journal(() => {
          present.delete(entry.key);
        });
      });
      return keys;
    };

    // ADR-39: at the first composition, the parts the server rendered under a key
    // that is not composed are removed from the slot; the composed ones are adopted (H1).
    const pruneServerParts = (context: TUnitContext, composed: ReadonlySet<string>): void => {
      context.project(
        context.resolve(context.designation()!),
        "prune server parts",
        (slot) => {
          for (const child of Array.from(slot.children)) {
            const key = child.getAttribute("data-bonsai-part");
            if (key !== null && !composed.has(key)) child.remove();
          }
        }
      );
    };

    const listens: NonNullable<TComponentDeclaration["listens"]>[number][] = [];
    for (const [namespace, entry] of Object.entries(features)) {
      for (const event of entry.listens) {
        listens.push({
          namespace,
          event,
          handler: (_payload, context) => {
            reconcile(context);
          }
        });
      }
    }

    // C.3, D12: a View whose element was not created is destroyed logically, with its
    // descendants. Only the instance this report is about: a View recreated since
    // under the same key belongs to a later unit, hence to a later report.
    const engaged = (lines: unknown, context: TUnitContext): void => {
      for (const line of lines as readonly TEffectLine[]) {
        if (line.outcome === "engaged") continue;
        for (const [key, current] of [...present]) {
          if (current.materialize !== line.label || current.createdBy !== context.cause.parentId) {
            continue;
          }
          context.destroy(current.handle);
          present.delete(key);
          context.journal(() => {
            present.set(key, current);
          });
        }
      }
    };

    return {
      name: this.constructor.name,
      // 11.1: a Composer belongs to the user interface, so it may listen to and
      // query the adapters of the interface (A4.b). It addresses no Command (D12).
      ui: true,
      // P2, D16: only the Channels whose `queries` is not empty may be queried.
      queriedNamespaces: Object.entries(features)
        .filter(([, entry]) => entry.queries.length > 0)
        .map(([namespace]) => namespace),
      listens,
      locals: { $effects: engaged },
      init: (context) => pruneServerParts(context, reconcile(context))
    };
  }
}

/**
 * ADR-46 — the `root` of the entries: only for a View that declares
 * `uiElements.root`, and required on each entry of such a View composed
 * several times, since one selector would then match several elements.
 */
function checkRoots(parameters: {
  readonly composition: ReadonlyArray<
    { readonly view: string; readonly key: string; readonly root?: string }
  >;
  readonly declaredRoot: (
    entry: { readonly view: string; readonly key: string }
  ) => string | undefined;
  readonly composer: string;
}): void {
  const { composition, declaredRoot, composer } = parameters;
  const counts = new Map<string, number>();
  for (const entry of composition) counts.set(entry.view, (counts.get(entry.view) ?? 0) + 1);
  for (const entry of composition) {
    const declared = declaredRoot(entry);
    if (entry.root !== undefined && declared === undefined) {
      throw new BonsaiError(
        "INVALID_ROOT",
        `entry "${entry.key}" of ${composer} gives a root to View "${entry.view}", which declares no uiElements.root (ADR-46)`,
        { component: composer }
      );
    }
    if (declared !== undefined && entry.root === undefined && counts.get(entry.view)! > 1) {
      throw new BonsaiError(
        "AMBIGUOUS_ROOT",
        `View "${entry.view}" is composed ${counts.get(entry.view)} times by ${composer}; ` +
          `entry "${entry.key}" has no root to identify its element (ADR-46)`,
        { component: composer, suggestion: "Give each entry of this View its own root." }
      );
    }
  }
}
