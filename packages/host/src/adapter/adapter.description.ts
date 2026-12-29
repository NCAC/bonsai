import type { TNotificationDescription, TOperationDescription } from "./adapter.description.types";

/**
 * Types a notification so that its capture and its treatment agree, inside a
 * description (the record of notifications cannot infer each one alone).
 */
export function notification<TReaction, TCaptured>(
  description: TNotificationDescription<TReaction, TCaptured>
): TNotificationDescription<TReaction, TCaptured> {
  return description;
}

/** Same as `notification`, for an operation and its result. */
export function operation<TReaction, TPayload, TResult, TNotification extends string = never>(
  description: TOperationDescription<TReaction, TPayload, TResult, TNotification>
): TOperationDescription<TReaction, TPayload, TResult, TNotification> {
  return description;
}
