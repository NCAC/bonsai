/**
 * Test helpers — DOM setup
 *
 * Prepares the DOM for the tests that need one: those of View, Composer,
 * Foundation, and the end-to-end tests. The tests of the kernel, the Entity and
 * the Feature need none.
 *
 * @jest-environment jsdom
 */

/**
 * Empties the DOM between two tests.
 * Call it in the beforeEach() of the tests that touch the DOM.
 */
export function resetDOM(): void {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
}

/**
 * Waits until a condition holds (the host notifies history traversals
 * asynchronously). Rejects after `timeoutMs`, so a failure points at the
 * condition instead of at a later assertion.
 */
export async function until(condition: () => boolean, timeoutMs = 1500): Promise<void> {
  const start = Date.now();
  while (!condition()) {
    if (Date.now() - start > timeoutMs) throw new Error("until(): condition not met in time");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}
