/**
 * @bonsai/foundation — Foundation abstract base class (migration lot M6.2)
 *
 * One Foundation per root (G6). It is a child of the root, which owns its
 * existence. It admits one element of the host as a distributable resource —
 * by default `body` — and attributes the content of its declared slots to
 * Composers. It creates no View (D11) and has no Channel in V1.
 *
 *   - `get composers()` — the slots of the admitted element, each with the
 *     Composer that receives its content. Read once, at startup (I67).
 *
 * A slot is a selector that must match exactly one element inside the admitted
 * element; otherwise its materialisation fails and is reported (Foundation §3).
 *
 * Removed with this lot: the `body` / `html` getters (the Foundation holds no
 * host element: theory D3, Foundation §2) and the `onAttach` / `onDetach`
 * hooks (global DOM listeners are a matter for adapters, D7).
 *
 * Invariants:
 *   I20  — Only Composers create or destroy Views
 *   I67  — Structural stability of the Foundation's first level (ADR-20)
 *
 * @packageDocumentation
 */

export { Foundation } from "./foundation.class";
export type {
  TFoundationOptions,
  TFoundationSlots,
  TSlotDeclaration
} from "./foundation.slots.types";
