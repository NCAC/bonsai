/**
 * @bonsai/application — Application class
 *
 * Capabilities (ADR-07, ADR-08, ADR-09):
 *   - constructor({ features, components?, causalBound? }) — declares the application manifest
 *   - start() — phased bootstrap on the communication kernel (migration lot M6.1):
 *       Phase 0a: namespace format validation (assertValidNamespace)
 *       Phase 0b: pure instantiation of the Features (inert ctor — I94)
 *       Phase 0c: read instance.dependencies (listens, queries, dependsOn) — cross-reference validation (I70)
 *       Phase 1: kernel startup — one `Root` per Application (G6); the Features
 *                become its children in an order that respects their initial
 *                initial dependencies (`dependsOn`, C.1); each creates its Entity,
 *                registers its handlers and runs `onInit()` inside the startup
 *                unit (§2.5, I56)
 *       Then the Foundation (if any), which creates its Composers, which
 *       create the Views (lot M6.2)
 *
 * Invariants:
 *   I23  — Application is dormant at runtime (no handle/emit/listen/request)
 *   I21  — The manifest guarantees uniqueness at compile time; Application
 *          validates format, reserved names and `channel` consistency at bootstrap
 *   I33  — An Application without a Foundation cannot render anything
 *          (still not enforced: the Foundation stays optional — a headless
 *          Application is legitimate in tests)
 *   I56  — Every Feature's onInit() runs before the Foundation is created
 *   I68  — The namespace is carried by the manifest, not by a static (ADR-08)
 *   I69  — The manifest is the single source of truth for identity (ADR-08)
 *   I70  — Every reference to an external namespace MUST be validated against
 *          the manifest — read from instance.dependencies (ADR-09)
 *   I71  — `RESERVED_NAMESPACES` is a framework constant (ADR-08)
 *   I94  — The Feature constructor is inert: it creates no Entity and
 *          touches no kernel; everything happens at startup (ADR-09)
 *
 * Not delivered yet:
 *   - stop()
 *   - SSR (serverState)
 *   - DevTools
 *   - ESM BonsaiRegistry
 *
 * @packageDocumentation
 */

export type { TApplicationAdapter } from "./application.adapters";
export { Application } from "./application.class";
export type { TApplicationSnapshot, TBonsaiDevTools } from "./application.devtools";
export type {
  TApplicationOptions,
  TFeaturesManifest,
  TStartOptions
} from "./application.options.types";
