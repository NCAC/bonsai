import { reasonOf } from "@bonsai/error";
import type {
  Root,
  TAdapterPart,
  TAdmission,
  TComponentDeclaration,
  TComponentHandle,
  TCorrelationToken,
  TDeferredHandler,
  TQueryHandler,
  TUnitContext
} from "@bonsai/kernel";
import type { TAdapterDependencies } from "../adapter.dependencies.types";
import type {
  TAdapterDescription,
  TAdapterHolds,
  TNotificationClassification,
  TNotificationDescription,
  TOperationDescription
} from "../adapter.description.types";
import { ClosedWorld } from "./adapter.closed-world";
import { notificationListeners } from "./adapter.notification-listeners";

/**
 * The engine of the adapters (ADR-36): turns the description of an adapter
 * into the declaration the kernel creates. Every operation that annex B.4
 * reserves to Bonsai lives here, once, for all adapters: identity and Channel,
 * connection to the source and observers of the host, admission and its
 * qualification by the closed world (C.4), causal context (G8, through the
 * kernel), integrated observation (C.5), effects and their correlated results
 * (C.3), held resources and destruction (B.2).
 */

// The engine handles every adapter: the description is typed by each adapter, not here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAnyDescription = TAdapterDescription<TAdapterPart, any, any, any, any, string>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAnyNotification = TNotificationDescription<any, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAnyOperation = TOperationDescription<any, any, any, string>;

// The engine handles every description through these erased types; the
// reactions it builds (`reactionOf`) are typed by each description, which the
// engine cannot name: each `as never` below hands a reaction back to its own
// description, the only one that knows its type.

/** What the engine needs to declare one adapter instance. */
export type TAdapterRuntime = {
  readonly name: string;
  readonly part: TAdapterPart;
  readonly namespace: string;
  readonly description: TAnyDescription;
  readonly dependencies: TAdapterDependencies;
  readonly root: Root;
  readonly window: Window;
  readonly document: Document;
  /** Removes the observers of the host and releases the held resources when aborted (B.2). */
  readonly signal: AbortSignal;
};

/** The result of an operation, captured at engagement and admitted as a correlated fact. */
type TResult =
  | { readonly operation: string; readonly ok: true; readonly value: unknown }
  | { readonly operation: string; readonly ok: false; readonly reason: string };

const TRUNK_EVENTS = ["refreshed", "failed"] as const;

/**
 * The declaration of an adapter to the kernel: its Channel, its operations as
 * Commands whose results come back as correlated facts, and its notifications.
 *
 * @internal
 */
export function declareAdapter(runtime: TAdapterRuntime): TComponentDeclaration {
  const { description, dependencies, namespace, part, root, signal } = runtime;
  const host = runtime.window;
  const operations = description.operations as Readonly<Record<string, TAnyOperation>>;
  const notifications = (description.notifications ?? {}) as Readonly<
    Record<string, TAnyNotification>
  >;

  let handle: TComponentHandle | null = null;
  let observation: unknown = undefined;
  const closedWorld = new ClosedWorld(host);
  const holds = new Map<string, () => void>();

  const admit = (
    local: string,
    payload: unknown,
    admission: TAdmission
  ): void => {
    if (handle !== null) root.admit(handle, { local, payload, admission });
  };
  const fail = (
    operation: string,
    reason: string,
    token: TCorrelationToken
  ): void =>
    admit(
      "result",
      { operation, ok: false, reason } satisfies TResult,
      { kind: "correlated", token }
    );

  const heldResources: TAdapterHolds = {
    hold: (key, dispose) => {
      holds.get(key)?.();
      holds.set(key, dispose);
    },
    release: (key) => {
      const dispose = holds.get(key);
      holds.delete(key);
      dispose?.();
    }
  };

  // ── What a treatment of the adapter may do (B.4: nothing reserved) ──
  const reactionOf = (context: TUnitContext): Record<string, unknown> => {
    const reaction: Record<string, unknown> = {
      get observation() {
        return observation;
      },
      cause: context.cause,
      observe: (next: unknown): void => {
        const previous = observation;
        observation = next;
        context.journal(() => {
          observation = previous;
        });
      },
      emit: (event: string, payload: unknown): void => context.emit(event, payload),
      perform: (operation: string, payload: unknown): void =>
        perform(
          context,
          operation,
          payload
        ),
      query: (
        token: { readonly namespace: string },
        name: string,
        params: unknown
      ): unknown =>
        context.query(
          token.namespace,
          name,
          params
        ),
      mayCommand: (): boolean => context.mayCommand()
    };
    // D17 extended: an adapter of the domain never commands.
    if (part === "interface") {
      reaction["trigger"] = (
        token: { readonly namespace: string },
        command: string,
        payload: unknown
      ): void =>
        context.trigger(
          token.namespace,
          command,
          payload
        );
    }
    return reaction;
  };

  // ── An operation: an effect engaged after validation, its result a continuation (C.3, G8) ──
  const perform = (
    context: TUnitContext,
    name: string,
    requested: unknown
  ): void => {
    const operation = operations[name]!;
    // Inside the unit: an invalid request fails it before anything is engaged (G7).
    const payload = operation.prepare === undefined ? requested : operation.prepare(requested);
    const token = context.correlate();
    context.prepareEffect(`${namespace}.${name}`, () => {
      const produces = operation.produces;
      if (produces === undefined) {
        let value: unknown;
        try {
          value = operation.effect(payload, heldResources);
        } catch (error) {
          fail(
            name,
            reasonOf(error),
            token
          );
          return;
        }
        admit(
          "result",
          { operation: name, ok: true, value } satisfies TResult,
          { kind: "correlated", token }
        );
        return;
      }
      // Closed world (C.4): engaged until the host notifies it or the window closes.
      const withdraw = closedWorld.engage(
        produces.notification,
        token,
        produces.within,
        () =>
          fail(
            name,
            produces.unnotified,
            token
          )
      );
      try {
        operation.effect(payload, heldResources);
      } catch (error) {
        withdraw();
        fail(
          name,
          reasonOf(error),
          token
        );
      }
    });
  };

  // ── A notification of the host: captured, then qualified (C.4) ──
  const { listenerOf, cancelFrames } = notificationListeners(
    host,
    closedWorld,
    admit
  );

  const locals: Record<string, TDeferredHandler> = {
    result: (payload, context) => {
      const result = payload as TResult;
      if (result.ok === false) {
        context.emit("failed", { operation: result.operation, reason: result.reason });
        return;
      }
      if (result.operation === "refresh") {
        description.refresh.react(result.value, reactionOf(context) as never);
        context.emit("refreshed", description.refresh.refreshed(result.value, observation));
        return;
      }
      operations[result.operation]!.react?.(result.value, reactionOf(context));
    }
  };
  for (const [name, notification] of Object.entries(notifications)) {
    locals[`notification.${name}`] = (payload, context) => {
      const { captured, classification, coalesced } = payload as {
        captured: unknown;
        classification: TNotificationClassification;
        coalesced: number;
      };
      notification.react(
        captured,
        reactionOf(context),
        classification,
        coalesced
      );
    };
  }
  if (description.started !== undefined) {
    const started = description.started;
    locals["started"] = (_payload, context) => started(reactionOf(context) as never);
  }

  const commands: Record<string, TDeferredHandler> = {
    // Common trunk: the host is read after validation, the reading integrated by the result.
    refresh: (_payload, context) => {
      const token = context.correlate();
      context.prepareEffect(`${namespace}.refresh`, () => {
        let value: unknown;
        try {
          value = description.read();
        } catch (error) {
          fail(
            "refresh",
            reasonOf(error),
            token
          );
          return;
        }
        admit(
          "result",
          { operation: "refresh", ok: true, value } satisfies TResult,
          {
            kind: "correlated",
            token
          }
        );
      });
    }
  };
  for (const name of Object.keys(operations)) {
    commands[name] = (payload, context) =>
      perform(
        context,
        name,
        payload
      );
  }

  const queries: Record<string, TQueryHandler> = {};
  for (
    const [name, answer] of Object.entries(
      description.queries as Readonly<
        Record<string, (observation: unknown, params: unknown) => unknown>
      >
    )
  ) {
    queries[name] = (params) => answer(observation, params);
  }

  const listens: Array<{ namespace: string; event: string; handler: TDeferredHandler }> = [];
  for (const [listened, handlers] of Object.entries(description.listen ?? {})) {
    for (
      const [event, handler] of Object.entries(
        (handlers ?? {}) as Readonly<
          Record<string, ((payload: unknown, reaction: never) => void) | undefined>
        >
      )
    ) {
      if (handler === undefined) continue;
      listens.push({
        namespace: listened,
        event,
        handler: (payload, context) => handler(payload, reactionOf(context) as never)
      });
    }
  }

  return {
    name: runtime.name,
    ui: part === "interface",
    channel: {
      namespace,
      events: [...Object.keys(description.events), ...TRUNK_EVENTS],
      commands,
      queries
    },
    queriedNamespaces: (dependencies.queries ?? []).map((token) => token.namespace),
    listens,
    locals,
    init: (context) => {
      handle = context.self;
      // The host is read at creation (9.10); the observation is published only if startup validates.
      observation = description.initial(description.read());
      context.journal(() => {
        observation = undefined;
      });
      context.prepareEffect(`${namespace}.observe`, () => {
        const options = { signal };
        for (const [name, notification] of Object.entries(notifications)) {
          const target: EventTarget | null = notification.target === "window"
            ? host
            : notification.target === "document"
            ? runtime.document
            : typeof host.matchMedia === "function"
            ? host.matchMedia(notification.target.media)
            : null;
          if (target === null) continue;
          target.addEventListener(
            notification.type,
            listenerOf(name, notification),
            options
          );
        }
        signal.addEventListener("abort", () => {
          cancelFrames();
          closedWorld.close();
          for (const key of [...holds.keys()]) heldResources.release(key);
        });
        if (description.started !== undefined) {
          admit(
            "started",
            null,
            { kind: "independent" }
          );
        }
      });
    }
  };
}
