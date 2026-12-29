/**
 * Execution kernel (migration lots M1–M6) — one Root per model.
 *
 * Realises the guarantees of the communication infrastructure
 * (docs/theorie.md §13 and annex C):
 *
 * - G1  delivery to the Channel owner, to subscription owners, to the author
 *       of a local message; responses to the author only.
 * - G2  values captured by copy at submission, responses at return (C.5).
 * - G3  no delivery to a destroyed Channel, subscription or component;
 *       reservations bound to a determined subscription (C.2, C.6).
 * - G5  deferred messages delivered only after the producing unit validates;
 *       Queries synchronous, refused towards a target not ready or active.
 * - G6  one registry per Root: no message crosses roots.
 * - G7  a failing unit restores what it journaled, drops its creations,
 *       destructions and deferred messages; Query errors poison the unit.
 * - G8  causal contexts created and propagated by the kernel only.
 * - D8  production order; subscription order; rank fixed at emission.
 * - D9  causal depth checked before any submission.
 * - C.3 effects prepared during the unit, engaged in order after it
 *       validates; a synchronous failure closes the resource the effect
 *       aims at (and, for a part, the parts below it), the rest goes on.
 *
 * Later lots added the Entity journal and invariants (M2), structural parts
 * and the host document (M3–M4), closed-world qualification of host sources
 * and D18 (M5).
 */

import { StartupError, TransportError } from "../kernel.errors";
import type { TComponentHandle, TManifestEntry } from "../types/kernel.component.types";
import type { TAdmission, TUnitContext } from "../types/kernel.contexts.types";
import type { TTraceEntry } from "../types/kernel.trace.types";
import { originContext } from "./root.causal-contexts";
import { inspectRoot, type TRootInspection } from "./root.inspection";
import { orderManifest } from "./root.manifest-order";
import type { TRootOptions } from "./root.options.types";
import { createRootState, type TRootState } from "./root.state";
import { declareComponent, initializeComponent } from "./structure/root.component-creation";
import { admit } from "./units/root.admission";
import { drain } from "./units/root.delivery";
import { runUnit } from "./units/root.unit-run";

/**
 * One Root per model (G6). The class only starts the model and admits the
 * facts of the host; the modules of this folder realise the guarantees, on a
 * state the class keeps private.
 */
export class Root {
  readonly #state: TRootState;

  constructor(options: TRootOptions) {
    this.#state = createRootState(options);
  }

  /** Technical trace, outside the application transport. */
  get trace(): readonly TTraceEntry[] {
    return this.#state.trace;
  }

  /**
   * Startup: an exceptional validation unit whose cause is an origin (§2.5).
   * Deferred messages and admissions wait for its success; its failure
   * abandons the model under construction (C.1).
   */
  start(init: (context: TUnitContext) => void): void {
    const state = this.#state;
    if (state.lifecycle !== "created") {
      throw new TransportError(
        "ROOT_ABANDONED",
        `root cannot start from state "${state.lifecycle}"`
      );
    }
    state.lifecycle = "starting";
    const cause = originContext(state, "startup");
    const failure = runUnit(state, {
      owner: state.rootRecord,
      cause,
      body: (context) => init(context)
    });
    if (failure !== null) {
      state.lifecycle = "abandoned";
      state.registry.clear();
      state.subscriptions.length = 0;
      state.queue.length = 0;
      throw new StartupError(failure.error);
    }
    state.lifecycle = "started";
    drain(state);
  }

  /**
   * Starts from a Manifest (16.9, D14). C.1: the root first declares all its
   * children and establishes their Channels, then initializes them in an
   * order that respects their initial Query dependencies; among children
   * without remaining dependency, declaration order decides; a cycle or an
   * unknown dependency is refused before startup. A Channel established does
   * not make its target consultable: a Query towards a child not yet
   * initialized fails as not ready (D14).
   */
  startFromManifest(entries: readonly TManifestEntry[]): void {
    const ordered = orderManifest(entries);
    const state = this.#state;
    this.start((context) => {
      const scope = { cause: context.cause, unit: state.currentUnit! };
      const declared = ordered.map((declaration) =>
        declareComponent(state, { ...scope, parent: state.rootRecord, declaration })
      );
      for (const record of declared) {
        initializeComponent(
          state,
          record,
          scope
        );
      }
    });
  }

  /**
   * Admission of an occurrence of the host or of an external system (A5.c).
   * The preamble mutates nothing: it checks the occurrence of life, qualifies
   * the context (C.4), captures the payload and queues a local message.
   */
  admit(
    target: TComponentHandle,
    { local, payload, admission }: {
      /** The local message of the target that admits the occurrence. */
      readonly local: string;
      readonly payload: unknown;
      /** Qualification of the occurrence (C.4): independent, correlated or unknown. */
      readonly admission: TAdmission;
    }
  ): void {
    admit(this.#state, { target, local, payload, admission });
  }

  /**
   * A reading of the living Channels, their subscribers and the state of the
   * Entities, for the DevTools (ADR-40). Outside the application transport
   * (O2): it admits nothing and creates no message.
   */
  inspect(): TRootInspection {
    return inspectRoot(this.#state);
  }
}
