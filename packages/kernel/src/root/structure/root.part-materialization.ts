/**
 * Materialization of an attributed part in the host document: an effect of
 * the container's owner, engaged after validation (D12, C.3).
 *
 * @internal
 */

import { BonsaiError } from "@bonsai/error";
import type { TCausalContext, TCreateOptions } from "../../types/kernel.component.types";
import type { TComponentRecord, TResourceRecord, TUnit } from "../root.records.types";
import type { TRootState } from "../root.state";
import { registerHostSources } from "./root.host-sources";
import { freeElements, markRoot, markSlot } from "./root.part-ownership";

/** Elements of parts adopted from a server rendering (ADR-24 H1, ADR-39). */
const adopted = new WeakSet<Element>();

/**
 * Whether the element of a part was adopted from a server rendering rather
 * than created (ADR-24 H1): its View then locates its nodes with `setup()`
 * instead of writing its template. Meaningful once the part is materialized,
 * that is in an engaged projection (C.3).
 *
 * @internal
 */
export function wasAdopted(element: Element): boolean {
  return adopted.has(element);
}

/** What the materialization of a part needs: its owner, its place, and the unit. */
export type TPartMaterialization = {
  /** The component the part is attributed to. */
  readonly record: TComponentRecord;
  readonly part: TResourceRecord;
  readonly placement: NonNullable<TCreateOptions["part"]>;
  readonly cause: TCausalContext;
  readonly unit: TUnit;
};

/** Prepares the effect; without a host document there is nothing to materialize. */
export function preparePartMaterialization(
  state: TRootState,
  { record, part, placement, cause, unit }: TPartMaterialization
): void {
  if (state.document === null) return;
  const document = state.document;
  const container = part.container!.resource;
  const portion = placement.portion;
  unit.effects.push({
    owner: record.parent!,
    label: `materialize ${part.handle.label}`,
    context: cause,
    target: { part },
    run: () => {
      if (!part.alive) return;
      const host = container.element;
      if (host === null) {
        throw new BonsaiError(
          "NOT_MATERIALIZED",
          `${container.handle.label} is not materialized (9.10)`
        );
      }
      const root = record.declaration.root;
      if (root !== undefined) {
        // ADR-46: an element rendered by the server, found in the container, adopted as it is.
        const selectors = placement.root === undefined ? [root] : [root, placement.root];
        const found = freeElements(host, selectors);
        if (found.length !== 1) {
          throw new BonsaiError(
            "ROOT_ELEMENT_NOT_FOUND",
            `root "${
              selectors.join(" + ")
            }" of "${portion}" matches ${found.length} free elements ` +
              `of ${container.handle.label}, expected exactly one`,
            { component: record.declaration.name }
          );
        }
        const element = found[0]!;
        adopted.add(element);
        markRoot(element);
        part.element = element;
        registerHostSources(state, { record, element });
        return;
      }
      let element: Element;
      if (placement.host !== undefined) {
        // A declared slot: exactly one existing element of the container (Foundation §3).
        const matches = host.querySelectorAll(placement.host);
        if (matches.length !== 1) {
          throw new BonsaiError(
            "SLOT_NOT_UNIQUE",
            `slot "${placement.host}" matches ${matches.length} elements of ${container.handle.label}, expected exactly one`
          );
        }
        element = matches[0]!;
        // The slot element stays the holder's; its content is the Composer's (I40).
        markSlot(element);
      } else {
        // H1: a part rendered by the server under the same key, and not occupied yet, is adopted.
        const occupied = new Set(Array.from(container.portions.values(), (each) => each.element));
        const rendered = Array.from(host.children).find((child) =>
          child.getAttribute("data-bonsai-part") === portion && !occupied.has(child)
        );
        if (rendered !== undefined) {
          adopted.add(rendered);
          part.element = rendered;
          registerHostSources(state, { record, element: rendered });
          return;
        }
        element = document.createElement("div");
        element.setAttribute("data-bonsai-part", portion);
        // Order is explicit: before the part named by `before`, otherwise at the end (Composer §1.3).
        const before = placement.before === undefined
          ? null
          : container.portions.get(placement.before)?.element ?? null;
        host.insertBefore(element, before !== null && before.parentNode === host ? before : null);
      }
      part.element = element;
      registerHostSources(state, { record, element });
    }
  });
}
