/**
 * Test — the runtime surface of each package, as its entry point exports it
 * (S5, I80). An export added or removed is a deliberate change of the API:
 * this list is updated with it. Internal exports are kept apart: other
 * packages of the framework use them, an application does not.
 */

import * as application from "@bonsai/application";
import * as composer from "@bonsai/composer";
import * as entity from "@bonsai/entity";
import * as error from "@bonsai/error";
import * as feature from "@bonsai/feature";
import * as foundation from "@bonsai/foundation";
import * as host from "@bonsai/host";
import * as kernel from "@bonsai/kernel";
import * as router from "@bonsai/router";
import * as view from "@bonsai/view";
import { describe, expect, it } from "@jest/globals";

/** Public, then internal (`@internal`), runtime exports of each package. */
const surfaces: Record<string, { module: object; public: string[]; internal: string[] }> = {
  application: { module: application, public: ["Application"], internal: [] },
  composer: { module: composer, public: ["Composer"], internal: [] },
  entity: {
    module: entity,
    public: ["Entity"],
    internal: ["bindEntityState", "describeEntity"]
  },
  error: {
    module: error,
    public: ["BonsaiError", "hardInvariant", "invariant", "isDev", "warning"],
    internal: ["ERROR_CATALOGUE", "reasonOf"]
  },
  feature: {
    module: feature,
    public: [
      "BonsaiNamespaceError",
      "Feature",
      "RESERVED_NAMESPACES",
      "assertValidNamespace",
      "isCamelCaseNamespace",
      "isReservedNamespace"
    ],
    internal: ["RESTORE_ENTITY", "describeFeature", "mergeConsumedChannels"]
  },
  foundation: { module: foundation, public: ["Foundation"], internal: [] },
  host: {
    module: host,
    public: [
      "Adapter",
      "AdapterBase",
      "ConnectivityAdapter",
      "DocumentAdapter",
      "EnvironmentAdapter",
      "HistoryAdapter",
      "LifecycleAdapter",
      "LocalStorageAdapter",
      "ScopedAdapter",
      "ScrollAdapter",
      "SessionStorageAdapter",
      "StorageAdapter",
      "ViewportAdapter",
      "documentProjections",
      "notification",
      "operation",
      "scrollProjections"
    ],
    internal: ["claimHost"]
  },
  kernel: {
    module: kernel,
    public: [
      "InvariantError",
      "ManifestError",
      "Root",
      "StartupError",
      "TransportError",
      "capture",
      "reportToConsole"
    ],
    internal: [
      "DESCRIBE",
      "describeComponent",
      "holdsAttributedContent",
      "ownerPartOf",
      "partElement",
      "wasAdopted"
    ]
  },
  router: {
    module: router,
    public: [
      "RouteEntity",
      "RouterFeature",
      "canonicalLocation",
      "parseLocation",
      "serializeRoute"
    ],
    internal: []
  },
  view: {
    module: view,
    public: ["Behavior", "ProjectionList", "ProjectionSwitch", "View", "bind", "bindLocal", "ui"],
    internal: []
  }
};

describe("Runtime surface of the packages (S5)", () => {
  it.each(Object.entries(surfaces))(
    "@bonsai/%s exports exactly its declared surface",
    (_name, surface) => {
      expect(Object.keys(surface.module).sort()).toEqual(
        [...surface.public, ...surface.internal].sort()
      );
    }
  );

  it.each(Object.entries(surfaces))("@bonsai/%s: every export is defined", (_name, surface) => {
    for (const [name, value] of Object.entries(surface.module)) {
      expect([name, value]).not.toEqual([name, undefined]);
    }
  });
});
