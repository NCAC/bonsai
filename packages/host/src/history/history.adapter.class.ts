import type { TAdapterToken } from "@bonsai/kernel";
import {
  canonicalLocation,
  RouterFeature,
  serializeRoute,
  type TNavigationMode
} from "@bonsai/router";
import { builtin } from "../adapter/adapter.builtin";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import { notification, operation } from "../adapter/adapter.description";
import type { TAdapterDescription, TAdapterReaction } from "../adapter/adapter.description.types";
import type { THistoryChannel, THistoryObservation, THistoryParams } from "./history.channel.types";

/**
 * HistoryAdapter — the adapter of the address and of the session history
 * (theory annex A.4, B.3; sheet `docs/adaptateurs/historique.md`; ADR-36).
 *
 * A built-in component of the user interface, child of the root, namespace
 * `history`. It is the only component that reads or writes the address. The
 * application reaches it in three ways:
 *
 *   - Commands `history:push|replace|back|forward|refresh`, addressed by
 *     components of the user interface only (A4.b, enforced by the kernel);
 *   - Query `history:location`: the observation integrated at initialisation
 *     or by an admission, never a fresh read of the host (C.5);
 *   - Events `history:navigated|requestResult|refreshed|failed`.
 *
 * It also projects the domain: on `router:routeChanged` it writes the entry
 * the mode asks for, unless the projection is already satisfied (B.5).
 *
 * Closed world (C.4): `back` and `forward` declare that they produce
 * `popstate`, so the base qualifies each `popstate` — independent when no
 * traversal is engaged (it grants the right to command, D18, and is relayed to
 * the router as `router:navigate { mode: "pop" }`), the result of the single
 * engaged traversal (a continuation, which keeps the right of the reaction
 * that requested it), or of unknown antecedent when several are engaged (no
 * right, no relay).
 *
 * The only extension point (B.4): `normalize`, a pure function on a location
 * already detached from the host.
 *
 * Known limits: `popstate` is the only notification listened to (`hashchange`
 * follows it for a change of fragment); a traversal is closed by the host
 * notification or after `traversalTimeoutMs` (open point of the sheet, rubric 30).
 */

const historyDependencies = {
  listens: [RouterFeature.channel],
  triggers: [RouterFeature.channel]
} as const;

type THistoryDependencies = typeof historyDependencies;
type THistoryReaction = TAdapterReaction<
  "interface",
  THistoryChannel,
  THistoryObservation,
  THistoryDependencies
>;

/** The next observation: a new location reached by `mode`. */
const advance = (
  previous: THistoryObservation,
  location: string,
  mode: THistoryObservation["mode"]
): THistoryObservation => Object.freeze({ location, mode, sequence: previous.sequence + 1 });

export class HistoryAdapter extends Adapter<
  "interface",
  THistoryChannel,
  THistoryObservation,
  string,
  THistoryDependencies,
  THistoryParams
> {
  static override readonly category = "history";
  static override readonly part = "interface";
  static override readonly perHost = true;
  static override readonly channel: TAdapterToken<THistoryChannel, "history", "interface"> = Object
    .freeze({
      namespace: "history",
      part: "interface"
    });

  get dependencies(): THistoryDependencies {
    return historyDependencies;
  }

  /**
   * The only extension point: puts a location, already detached from the
   * host, in the form the application wants (B.4). Applied to every location
   * observed or written; it must be a pure function of its argument.
   */
  protected normalize(location: string): string {
    return location;
  }

  protected describe(
    host: TAdapterHost<THistoryParams>
  ): TAdapterDescription<
    "interface",
    THistoryChannel,
    THistoryObservation,
    THistoryDependencies,
    string,
    "popstate"
  > {
    const { window } = host;
    const within = host.params.traversalTimeoutMs ?? 2000;
    const canonical = (location: string): string => this.normalize(canonicalLocation(location));
    const readHost = (): string =>
      canonical(window.location.pathname + window.location.search + window.location.hash);
    const write = (method: "pushState" | "replaceState") =>
      operation<THistoryReaction, { readonly location: string }, string>({
        prepare: ({ location }) => ({ location: canonical(location) }),
        effect: ({ location }) => {
          window.history[method](
            null,
            "",
            location
          );
          return readHost();
        },
        react: (location, reaction) => {
          const mode = method === "pushState" ? "push" : "replace";
          reaction.observe(advance(
            reaction.observation,
            location,
            mode
          ));
          reaction.emit("requestResult", { operation: mode, location });
        }
      });
    const traverse = (direction: "back" | "forward") =>
      operation<THistoryReaction, null, void, "popstate">({
        effect: () => window.history[direction](),
        produces: {
          notification: "popstate",
          within,
          unnotified: "no traversal was notified by the host"
        }
      });

    return {
      read: readHost,
      initial: (location) => Object.freeze({ location, mode: "initial", sequence: 1 }),
      // The address found at startup enters the model as an independent fact (A5.c).
      started: (reaction) => {
        const { location } = reaction.observation;
        reaction.emit("navigated", { location, mode: "initial", classification: "independent" });
        reaction.trigger(
          RouterFeature.channel,
          "navigate",
          { location, mode: "replace" satisfies TNavigationMode }
        );
      },
      refresh: {
        react: (location, reaction) => {
          reaction.observe(advance(
            reaction.observation,
            location,
            reaction.observation.mode
          ));
          reaction.emit("requestResult", { operation: "refresh", location });
        },
        refreshed: (location) => ({ location })
      },
      events: { navigated: true, requestResult: true },
      notifications: {
        popstate: notification<THistoryReaction, string>({
          target: "window",
          type: "popstate",
          origin: "closed-world",
          capture: () => readHost(),
          react: (
            location,
            reaction,
            classification
          ) => {
            reaction.observe(advance(
              reaction.observation,
              location,
              "pop"
            ));
            reaction.emit("navigated", { location, mode: "pop", classification });
            // Relayed to the domain only if the right to command exists (D18, C.4).
            if (reaction.mayCommand()) {
              reaction.trigger(
                RouterFeature.channel,
                "navigate",
                { location, mode: "pop" satisfies TNavigationMode }
              );
            }
          }
        })
      },
      operations: {
        push: write("pushState"),
        replace: write("replaceState"),
        back: traverse("back"),
        forward: traverse("forward")
      },
      queries: { location: (observation) => observation },
      // Projection of the domain onto the address (A4.d, B.5). An Event grants no right to command (D18).
      listen: {
        router: {
          routeChanged: ({ route, mode }, reaction) => {
            const desired = canonical(serializeRoute(route));
            if (mode === "push") {
              reaction.perform("push", { location: desired }); // a new entry may be the requested effect
            } else if (desired !== reaction.observation.location) {
              reaction.perform("replace", { location: desired }); // replace, or a redirection after a traversal
            }
          }
        }
      }
    };
  }
}

builtin(HistoryAdapter);
