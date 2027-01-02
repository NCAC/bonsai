import type { TAdapterToken } from "@bonsai/kernel";
import { builtin } from "../adapter/adapter.builtin";
import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import type { TNoAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification } from "../adapter/adapter.description";
import type {
  TAdapterDescription,
  TAdapterReaction,
  TNotificationClassification
} from "../adapter/adapter.description.types";

/**
 * What the connectivity adapter knows of the network: online, offline, or
 * unknown (`null`) when the host does not say. "Online" is an observation of
 * the host, not a proof of access to any outside system (sheet, rubric 9).
 */
export type TConnectivityReading = { readonly online: boolean | null };

/** The observation of the connectivity adapter, with the sequence of its changes. */
export type TConnectivityObservation = TConnectivityReading & { readonly sequence: number };

/**
 * The Channel of the connectivity adapter (sheet `docs/adaptateurs/connectivite.md`).
 *
 *   - Commands: `refresh` (common trunk) only.
 *   - Queries: `online` — the integrated observation only, never `navigator.onLine` afresh.
 *   - Events: `online`, `offline`, `refreshed`, `failed`.
 */
export type TConnectivityChannel = TAdapterChannel<{
  readonly commands: Readonly<Record<never, never>>;
  readonly events: {
    readonly online: { readonly classification: TNotificationClassification };
    readonly offline: { readonly classification: TNotificationClassification };
  };
  readonly queries: { readonly online: { readonly params: null; readonly result: boolean | null } };
}, TConnectivityReading>;

type TConnectivityReaction = TAdapterReaction<
  "domain",
  TConnectivityChannel,
  TConnectivityObservation,
  TNoAdapterDependencies
>;

/**
 * ConnectivityAdapter — the network connection as the host reports it (sheet
 * `docs/adaptateurs/connectivite.md`, ADR-38). An adapter of the domain, one per root.
 *
 * No operation of the model takes the host online or offline: by the closed
 * world (C.4), each `online` / `offline` notification is an independent fact,
 * which a Feature may treat as such.
 */
export class ConnectivityAdapter extends Adapter<
  "domain",
  TConnectivityChannel,
  TConnectivityObservation,
  TConnectivityReading,
  TNoAdapterDependencies,
  Readonly<Record<never, never>>
> {
  static override readonly category = "connectivity";
  static override readonly part = "domain";
  static override readonly channel: TAdapterToken<TConnectivityChannel, "connectivity", "domain"> =
    Object.freeze({
      namespace: "connectivity",
      part: "domain"
    });

  get dependencies(): TNoAdapterDependencies {
    return {};
  }

  protected describe(
    host: TAdapterHost<Readonly<Record<never, never>>>
  ): TAdapterDescription<
    "domain",
    TConnectivityChannel,
    TConnectivityObservation,
    TNoAdapterDependencies,
    TConnectivityReading,
    "online" | "offline"
  > {
    const { navigator } = host.window;
    const change = (online: boolean) =>
      notification<TConnectivityReaction, boolean>({
        target: "window",
        type: online ? "online" : "offline",
        origin: "closed-world",
        capture: () => online,
        react: (
          now,
          reaction,
          classification
        ) => {
          reaction.observe(
            Object.freeze({ online: now, sequence: reaction.observation.sequence + 1 })
          );
          reaction.emit(now ? "online" : "offline", { classification });
        }
      });
    return {
      read: () =>
        Object.freeze({ online: typeof navigator.onLine === "boolean" ? navigator.onLine : null }),
      initial: (reading) => Object.freeze({ ...reading, sequence: 0 }),
      refresh: {
        react: (reading, reaction) =>
          reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
        refreshed: (reading) => reading
      },
      events: { online: true, offline: true },
      notifications: { online: change(true), offline: change(false) },
      operations: {},
      queries: { online: (observation) => observation.online }
    };
  }
}

builtin(ConnectivityAdapter);
