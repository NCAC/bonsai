import type { TAdmission } from "@bonsai/kernel";
import type { TNotificationDescription } from "../adapter.description.types";
import type { ClosedWorld } from "./adapter.closed-world";

/**
 * The listeners of the notifications of an adapter (C.4, D19, ADR-38): each
 * occurrence admitted by the source is captured, qualified at the moment of its
 * admission, and admitted — at once, or, with `coalesce: "frame"`, the last one
 * of each frame of display, the others abandoned and counted.
 *
 * @internal
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAnyNotification = TNotificationDescription<any, any>;

export function notificationListeners(
  host: Window,
  closedWorld: ClosedWorld,
  admit: (
    local: string,
    payload: unknown,
    admission: TAdmission
  ) => void
): {
  readonly listenerOf: (name: string, notification: TAnyNotification) => (event: Event) => void;
  readonly cancelFrames: () => void;
} {
  /** Admits one captured occurrence, qualified at the moment of its admission (C.4). */
  const admitNotification = (
    name: string,
    notification: TAnyNotification,
    captured: unknown,
    coalesced: number
  ) => {
    const local = `notification.${name}`;
    if (notification.origin === "unknown") {
      admit(
        local,
        { captured, classification: "unknown", coalesced },
        { kind: "unknown" }
      );
      return;
    }
    const { classification, admission } = closedWorld.qualify(name);
    admit(
      local,
      { captured, classification, coalesced },
      admission
    );
  };
  /** Frames requested and not yet run, cancelled when the root stops. */
  const frames = new Set<number>();
  const listenerOf = (name: string, notification: TAnyNotification) => {
    let pending: { captured: unknown; coalesced: number } | null = null;
    return (event: Event): void => {
      if (notification.admits !== undefined && !notification.admits(event)) return;
      const captured: unknown = notification.capture(event);
      if (notification.coalesce !== "frame") {
        admitNotification(
          name,
          notification,
          captured,
          0
        );
        return;
      }
      // D19: the last occurrence of the frame is kept; those before it are abandoned.
      if (pending !== null) {
        pending = { captured, coalesced: pending.coalesced + 1 };
        return;
      }
      pending = { captured, coalesced: 0 };
      const frame = host.requestAnimationFrame(() => {
        frames.delete(frame);
        const last = pending!;
        pending = null;
        admitNotification(
          name,
          notification,
          last.captured,
          last.coalesced
        );
      });
      frames.add(frame);
    };
  };
  const cancelFrames = (): void => {
    for (const frame of frames) host.cancelAnimationFrame(frame);
    frames.clear();
  };
  return { listenerOf, cancelFrames };
}
