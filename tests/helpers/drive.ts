/**
 * Test harness for the domain layer on the kernel (lot M6.1).
 *
 * The domain never speaks by itself: something has to address Commands to it
 * and ask it Queries. In an application that something is the user interface;
 * here it is a probe component of the same root, driven from outside through
 * admissions of independent facts (A5.b), exactly like a click.
 */

import { Application, type TFeaturesManifest } from "@bonsai/application";
import type { Root, TComponentHandle, TManifestEntry, TTraceEntry } from "@bonsai/kernel";

export type TDrive = {
  readonly application: Application;
  readonly root: Root;
  /** Addresses a Command as an independent fact would (admitted, then drained). */
  send(
    namespace: string,
    command: string,
    payload?: unknown
  ): void;
  /** Asks a Query and returns its result (throws if the probe's unit failed). */
  ask<TResult = unknown>(
    namespace: string,
    name: string,
    params?: unknown
  ): TResult;
  /** Events received by the probe, in order. */
  readonly received: Array<{ namespace: string; event: string; payload: unknown }>;
  /** Failed units, in order. */
  failures(): Array<Extract<TTraceEntry, { type: "unit-failed" }>>;
};

export function drive(
  features: TFeaturesManifest,
  options: {
    listen?: ReadonlyArray<{ namespace: string; event: string }>;
    components?: readonly TManifestEntry[];
    causalBound?: number;
    foundation?: ConstructorParameters<typeof Application>[0] extends infer Options
      ? (Options extends { foundation?: infer FoundationClass } ? FoundationClass : never)
      : never;
    document?: Document;
    anchor?: string;
    router?: boolean;
    adapters?: ConstructorParameters<typeof Application>[0] extends infer Options
      ? (Options extends { adapters?: infer Adapters } ? Adapters : never)
      : never;
    adapterOptions?: ConstructorParameters<typeof Application>[0] extends infer Options
      ? (Options extends { adapterOptions?: infer AdapterOptions } ? AdapterOptions : never)
      : never;
    /** Technical sink of the trace; `null` by default, so that failures under test stay off the console. */
    onTrace?: ((entry: TTraceEntry) => void) | null;
  } = {}
): TDrive {
  let probe!: TComponentHandle;
  const received: TDrive["received"] = [];
  let answer: { value?: unknown; done: boolean } = { done: false };

  const probeDeclaration: TManifestEntry = {
    name: "probe",
    ui: true,
    // The probe stands for any user interface: it may query every Channel of the root (P2).
    queriedNamespaces: [
      ...Object.keys(features),
      ...(options.router === true ? ["router"] : []),
      ...(options.adapters ?? []).map((adapter) => adapter.category)
    ],
    init: (probeContext) => {
      probe = probeContext.self;
    },
    listens: (options.listen ?? []).map(({ namespace, event }) => ({
      namespace,
      event,
      handler: (payload: unknown) => {
        received.push({ namespace, event, payload });
      }
    })),
    locals: {
      send: (payloadValue, context) => {
        const { namespace, command, payload } = payloadValue as {
          namespace: string;
          command: string;
          payload?: unknown;
        };
        context.trigger(
          namespace,
          command,
          payload
        );
      },
      ask: (payload, context) => {
        const { namespace, name, params } = payload as {
          namespace: string;
          name: string;
          params?: unknown;
        };
        answer = {
          value: context.query(
            namespace,
            name,
            params
          ),
          done: true
        };
      }
    }
  };

  const application = new Application({
    features,
    components: [...(options.components ?? []), probeDeclaration],
    onTrace: options.onTrace ?? null,
    ...(options.causalBound === undefined ? {} : { causalBound: options.causalBound }),
    ...(options.foundation === undefined ? {} : { foundation: options.foundation }),
    ...(options.document === undefined ? {} : { document: options.document }),
    ...(options.anchor === undefined ? {} : { anchor: options.anchor }),
    ...(options.router === undefined ? {} : { router: options.router }),
    ...(options.adapters === undefined ? {} : { adapters: options.adapters }),
    ...(options.adapterOptions === undefined ? {} : { adapterOptions: options.adapterOptions })
  });
  application.start();
  const root = application.root!;

  const failures = (): ReturnType<TDrive["failures"]> =>
    root.trace.filter((entry): entry is Extract<TTraceEntry, { type: "unit-failed" }> =>
      entry.type === "unit-failed"
    );

  return {
    application,
    root,
    received,
    failures,
    send: (
      namespace,
      command,
      payload
    ) => {
      root.admit(probe, {
        local: "send",
        payload: { namespace, command, payload },
        admission: { kind: "independent" }
      });
    },
    ask: <TResult>(
      namespace: string,
      name: string,
      params?: unknown
    ): TResult => {
      answer = { done: false };
      const before = failures().length;
      root.admit(probe, {
        local: "ask",
        payload: { namespace, name, params },
        admission: { kind: "independent" }
      });
      if (!answer.done) {
        const failed = failures().slice(before).at(-1);
        throw failed?.error ?? new Error(`Query ${namespace}:${name} produced no answer`);
      }
      return answer.value as TResult;
    }
  };
}
