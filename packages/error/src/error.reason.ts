/**
 * The reason of a failure, as an Event or a report carries it: the message of
 * an `Error`, or the text of any other thrown value.
 *
 * @internal
 */
export function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
