/**
 * @jest-environment jsdom
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * Stratum 0 — cumulative regression suite
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * This file is the cumulative entry point of every validated test of
 * stratum 0. Each merged pull request adds its test files here.
 *
 * Goal: no test validated before breaks with a new increment (PI).
 *
 * ── History of the additions ──────────────────────────────────────────
 *
 * | PR   | Date       | Tests added                                      |
 * |------|------------|--------------------------------------------------|
 * | #2   | 2026-04-17 | channel.basic, radio.singleton                   |
 * | #5   | 2026-04-20 | entity.basic                                     |
 * | #7   | 2026-04-20 | feature.basic (ex feature.core)                  |
 * | #8   | 2026-04-20 | view.basic (ex view.core)                        |
 * | M6.3b | 2026-11-01 | channel.basic, radio.singleton, channel.class, radio.singleton (unit) removed with the classes; kernel/root.test replaces them |
 * | M6.2 | 2026-11-01 | view.basic, composer.basic, foundation.basic replaced by domain/{view,composer,foundation}.test |
 * | M6.1 | 2026-11-01 | entity.basic and feature.basic replaced by        |
 * |      |            | tests/unit/domain/{entity,feature}.test (kernel) |
 * | code-style | 2026-12-21 | kernel/root.test and domain/{entity,feature,view,composer}.test split into folders (S7) |
 *
 * ── Usage ──────────────────────────────────────────────────────────────
 *
 *   pnpm test:strate-0:regression
 *   npx jest tests/unit/strate-0/strate-0.regression.test.ts
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ── PR #2 — three-lane Channel and Radio: removed in favour of the kernel (lot M6.3b) ──
import "../kernel/root/root.delivery.test";
import "../kernel/root/root.isolation-and-causality.test";
import "../kernel/root/root.refusals.test";
import "../kernel/root/root.rollback.test";
import "../kernel/root/root.startup-and-effects.test";
import "../kernel/root/root.unit-lifecycle.test";

// ── PR #5, #7 — Entity and Feature: moved onto the kernel (lot M6.1) ──
import "../domain/entity/entity.notifications-and-rollback.test";
import "../domain/entity/entity.state-and-mutation.test";
import "../domain/feature/feature.handlers.test";
import "../domain/feature/feature.queries-and-lifecycle.test";

// ── PR #8 — View, Composer, Foundation: moved onto the kernel (lot M6.2) ──
import "../domain/view/view.composition.test";
import "../domain/view/view.declaration-checks.test";
import "../domain/view/view.default-action.test";
import "../domain/view/view.facts-and-projections.test";
import "../domain/composer/composer.failed-elements.test";
import "../domain/composer/composer.reconciliation.test";
import "../domain/foundation.test";
