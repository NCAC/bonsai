/**
 * Test — C.1, D14: the root declares all its children and establishes their
 * Channels before any initial consultation, then initializes them in the order
 * of their dependencies. A Channel established does not make its target
 * consultable.
 */

import { Root, type TManifestEntry } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

const startupError = (entries: readonly TManifestEntry[]): string => {
  try {
    new Root({ causalBound: 50 }).startFromManifest(entries);
  } catch (error) {
    return String((error as { cause?: unknown }).cause ?? error);
  }
  return "";
};

/** A child with a Channel that answers a Query. */
const stock: TManifestEntry = {
  name: "stock",
  channel: { namespace: "stock", queries: { count: () => 3 } }
};

describe("Startup: Channels established before the initial consultations (C.1, D14)", () => {
  it("a Query towards a child declared later, without dependency, fails as not ready — not as unknown", () => {
    const hasty: TManifestEntry = {
      name: "cart",
      queriedNamespaces: ["stock"],
      init: (context) => {
        context.query(
          "stock",
          "count",
          null
        );
      }
    };
    expect(startupError([hasty, stock])).toMatch(
      /\[TARGET_NOT_READY\] — stock is not ready \(C\.1\)/
    );
  });

  it("with the dependency declared, the child is initialized first and answers", () => {
    const counts: number[] = [];
    const patient: TManifestEntry = {
      name: "cart",
      queriedNamespaces: ["stock"],
      dependsOn: ["stock"],
      init: (context) => {
        counts.push(context.query(
          "stock",
          "count",
          null
        ) as number);
      }
    };
    new Root({ causalBound: 50 }).startFromManifest([patient, stock]);
    expect(counts).toEqual([3]);
  });

  it("a Query towards a namespace no child declares still fails as unknown", () => {
    const lost: TManifestEntry = {
      name: "cart",
      queriedNamespaces: ["nowhere"],
      init: (context) => {
        context.query(
          "nowhere",
          "count",
          null
        );
      }
    };
    expect(startupError([lost])).toMatch(/UNKNOWN_TARGET/);
  });

  it("an Event emitted during startup reaches a child declared after its author (D8)", () => {
    const received: string[] = [];
    const author: TManifestEntry = {
      name: "cart",
      channel: { namespace: "cart", events: ["restored"] },
      init: (context) => context.emit("restored", null)
    };
    const listener: TManifestEntry = {
      name: "badge",
      listens: [{ namespace: "cart", event: "restored", handler: () => received.push("restored") }]
    };
    new Root({ causalBound: 50 }).startFromManifest([author, listener]);
    expect(received).toEqual(["restored"]);
  });
});
