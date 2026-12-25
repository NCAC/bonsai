/**
 * Type tests — the projections of the document adapter (ADR-37).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive".
 *
 * Covers:
 *   - a projection handles only Events of the Channels it listens to, with their payloads;
 *   - it asks only the Queries of the Channels it declares;
 *   - the document is an adapter of the user interface: a Feature may not declare it (A4.b).
 *
 * @jest-environment node
 */

import type { TFeatureDependencies } from "@bonsai/feature";
import { DocumentAdapter, documentProjections } from "@bonsai/host";
import { RouterFeature } from "@bonsai/router";
import { describe, expect, it } from "@jest/globals";

const valid = documentProjections({
  dependencies: { listens: [RouterFeature.channel], queries: [RouterFeature.channel] },
  on: {
    router: {
      routeChanged: ({ route }, document) => {
        document.setTitle(route.path);
        document.query(
          RouterFeature.channel,
          "currentRoute",
          null
        ).path.toUpperCase();
      }
    }
  }
});

const unknownEvent = documentProjections({
  dependencies: { listens: [RouterFeature.channel] },
  on: {
    router: {
      // @ts-expect-error — the router emits no `navigated`
      navigated: () => undefined
    }
  }
});

const undeclaredQuery = documentProjections({
  dependencies: { listens: [RouterFeature.channel] },
  on: {
    router: {
      routeChanged: (_payload, document) => {
        document.query(
          // @ts-expect-error — the router is listened to, not queried
          RouterFeature.channel,
          "currentRoute",
          null
        );
      }
    }
  }
});

const featureReachingTheDocument = {
  // @ts-expect-error — the document belongs to the user interface (A4.b)
  adapters: { triggers: [DocumentAdapter.channel] }
} as const satisfies TFeatureDependencies;

describe("Projections of the document (ADR-37)", () => {
  it("the declarations above hold at the type level", () => {
    expect([valid, unknownEvent, undeclaredQuery, featureReachingTheDocument])
      .toHaveLength(4);
  });
});
