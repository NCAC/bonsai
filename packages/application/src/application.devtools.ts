import { BonsaiError } from "@bonsai/error";
import { RESTORE_ENTITY } from "@bonsai/feature";
import type { Root, TChannelRegistryEntry, TTraceEntry } from "@bonsai/kernel";

/**
 * The DevTools of an Application (ADR-40), enabled by its option `devTools`.
 *
 * Reading — trace, registry, causal chain, errors, snapshot — stays outside
 * the application transport (O2): it admits nothing and creates no message.
 * Restoring changes the model: it is an admission (A5.c), checked whole before
 * anything changes, then admitted Feature by Feature with an unknown
 * antecedent, which grants no right to command (D18).
 */

/** The state of the Entities, by namespace of their Feature. */
export type TApplicationSnapshot = {
  readonly entities: Readonly<Record<string, unknown>>;
};

/** What the DevTools let a developer observe of a started Application (ADR-40). */
export type TBonsaiDevTools = {
  /** Observes the trace as it is written; returns the unsubscription. */
  onTrace(listener: (entry: TTraceEntry) => void): () => void;
  /** The living Channels: Commands, Queries, Events with their subscribers in order of delivery. */
  getChannelRegistry(): TChannelRegistryEntry[];
  /** The entries whose context is `contextId` or descends from it, in the order of the trace. */
  getCausalChain(contextId: string): TTraceEntry[];
  /** The failed units, filtered by `code` of `BonsaiError` if given. */
  getErrors(code?: string): Extract<TTraceEntry, { type: "unit-failed" }>[];
  /** The current state of every Entity (frozen). */
  getSnapshot(): TApplicationSnapshot;
  /**
   * Restores the state of the Entities named by the snapshot; the others keep
   * theirs. All is checked first — known namespaces, schema and invariants of
   * each Entity —, so that a refusal changes nothing.
   *
   * @throws BonsaiError `INVALID_SNAPSHOT`.
   */
  restoreSnapshot(snapshot: TApplicationSnapshot): void;
};

/** The DevTools, and the sink through which the Application feeds their listeners. */
export type TDevToolsBinding = {
  readonly devTools: TBonsaiDevTools;
  readonly sink: (entry: TTraceEntry) => void;
};

/** Creates the DevTools of an Application, reading its root once started (ADR-40). */
export function createDevTools(rootOf: () => Root | null): TDevToolsBinding {
  const listeners = new Set<(entry: TTraceEntry) => void>();
  const started = (): Root => {
    const root = rootOf();
    if (root === null) {
      throw new BonsaiError("NOT_STARTED", "the DevTools need a started Application");
    }
    return root;
  };
  const refuse = (reason: string, cause?: unknown): never => {
    throw new BonsaiError(
      "INVALID_SNAPSHOT",
      `the snapshot cannot be restored: ${reason}`,
      { cause }
    );
  };

  const devTools: TBonsaiDevTools = Object.freeze({
    onTrace: (listener: (entry: TTraceEntry) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getChannelRegistry: () => started().inspect().channels(),
    getCausalChain: (contextId: string) => {
      const chain = new Set([contextId]);
      return started().trace.filter((entry) => {
        if (!("context" in entry)) return false;
        const { id, parentId } = entry.context;
        if (chain.has(id) || (parentId !== null && chain.has(parentId))) {
          chain.add(id);
          return true;
        }
        return false;
      });
    },
    getErrors: (code?: string) =>
      started().trace.filter((entry): entry is Extract<TTraceEntry, { type: "unit-failed" }> =>
        entry.type === "unit-failed" &&
        (code === undefined || (entry.error as { code?: unknown } | null)?.code === code)
      ),
    getSnapshot: () => Object.freeze({ entities: Object.freeze(started().inspect().entities()) }),
    restoreSnapshot: (snapshot: TApplicationSnapshot) => {
      const root = started();
      const inspection = root.inspect();
      const entities = snapshot?.entities;
      if (entities === null || typeof entities !== "object") refuse("it has no `entities`");
      const living = inspection.entities();
      const restorations = Object.entries(entities).map(([namespace, state]) => {
        const owner = inspection.ownerOf(namespace);
        if (owner === null || !(namespace in living)) {
          refuse(`"${namespace}" names no Entity of this root`);
        }
        let json: string | undefined;
        try {
          json = JSON.stringify(state);
        } catch (error) {
          refuse(`the state of "${namespace}" is not JSON`, error);
        }
        if (json === undefined) refuse(`the state of "${namespace}" is not JSON`);
        const failure = inspection.checkEntity(namespace, state);
        if (failure !== null) {
          refuse(`the state of "${namespace}" breaks its Entity`, failure.error);
        }
        return { owner: owner!, state: JSON.parse(json!) as unknown };
      });
      // Checked whole: now admitted, each in the unit of its Feature (G7).
      for (const { owner, state } of restorations) {
        root.admit(owner, {
          local: RESTORE_ENTITY,
          payload: state,
          admission: { kind: "unknown" }
        });
      }
    }
  });

  const sink = (entry: TTraceEntry): void => {
    for (const listener of listeners) {
      try {
        listener(entry);
      } catch {
        // A listener is technical: its failure changes nothing in the model (O2).
      }
    }
  };
  return { devTools, sink };
}
