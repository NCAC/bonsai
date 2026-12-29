import type { TAdmission, TCorrelationToken } from "@bonsai/kernel";
import type { TNotificationClassification } from "../adapter.description.types";

/** An operation engaged that may produce a notification, waiting for it. */
type TEngaged = {
  readonly token: TCorrelationToken;
  tainted: boolean;
  timer: number | null;
};

/** How an occurrence of a notification is admitted. */
export type TQualification = {
  readonly classification: TNotificationClassification;
  readonly admission: TAdmission;
};

/**
 * The closed world of one adapter (C.4, B.7): the operations engaged that may
 * produce a notification of the host, by notification. An occurrence that no
 * engaged operation could have produced is independent; with exactly one
 * engaged, it is its result; with several, nothing tells them apart and its
 * antecedent is unknown. No equality of value and no temporal proximity
 * proves a parent.
 */
export class ClosedWorld {
  readonly #engaged = new Map<string, TEngaged[]>();
  readonly #host: Window;

  constructor(host: Window) {
    this.#host = host;
  }

  /**
   * Records an operation engaged that may produce `notification`. After
   * `within` milliseconds without it, the operation is given up and `onTimeout` runs.
   * Returns how to withdraw it when its effect fails synchronously.
   */
  engage(
    notification: string,
    token: TCorrelationToken,
    within: number,
    onTimeout: () => void
  ): () => void {
    const waiting = this.#engaged.get(notification) ?? [];
    this.#engaged.set(notification, waiting);
    const entry: TEngaged = { token, tainted: false, timer: null };
    waiting.forEach((other) => {
      other.tainted = true; // several engaged at once: nothing tells them apart
      entry.tainted = true;
    });
    waiting.push(entry);
    const withdraw = (): boolean => {
      const index = waiting.indexOf(entry);
      if (index < 0) return false;
      waiting.splice(index, 1);
      if (entry.timer !== null) this.#host.clearTimeout(entry.timer);
      return true;
    };
    entry.timer = this.#host.setTimeout(() => {
      entry.timer = null;
      if (withdraw()) onTimeout();
    }, within);
    return () => void withdraw();
  }

  /** Qualifies an occurrence of `notification`, closing the operation it is the result of. */
  qualify(notification: string): TQualification {
    const entry = this.#engaged.get(notification)?.shift();
    if (entry === undefined) {
      return { classification: "independent", admission: { kind: "independent" } };
    }
    if (entry.timer !== null) this.#host.clearTimeout(entry.timer);
    if (entry.tainted) return { classification: "unknown", admission: { kind: "unknown" } };
    return { classification: "correlated", admission: { kind: "correlated", token: entry.token } };
  }

  /** Gives up every engaged operation, without result: the root ends (B.2). */
  close(): void {
    for (const waiting of this.#engaged.values()) {
      waiting.splice(0).forEach((entry) =>
        entry.timer !== null && this.#host.clearTimeout(entry.timer)
      );
    }
  }
}
