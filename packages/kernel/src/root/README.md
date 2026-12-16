# Execution kernel

Execution kernel required by the theory
([docs/theorie.md](../../../../docs/theorie.md), §13 and annex C), exported by
`@bonsai/kernel`. Started as the prototype of migration lot M1; the domain layer
(`Feature`, `Entity`, `Application`) runs on it since lot M6.1, the concrete
layers since M6.2, and the legacy `Channel` class was removed in M6.3b.

`Root` is split into modules that share one state object, `TRootState`: the
class keeps it in a private field and never hands it out (G6).

| File | Content |
| --- | --- |
| `root.class.ts` | `Root`: startup (§2.5), startup from a Manifest (C.1), admission of host facts, trace |
| `root.state.ts` | `TRootState`: registry, queue, trace and unit in progress, one of each per model (G6); identifiers; trace with an optional technical sink `onTrace` (O2) |
| `root.records.types.ts` | Internal records: components, resources and parts, Channels, subscriptions, deliveries, prepared effects, units |
| `root.options.types.ts` | `TRootOptions` |
| `root.causal-contexts.ts` | Causal contexts, created by the kernel only (G8) |
| `root.manifest-order.ts` | Creation order of a Manifest by initial dependencies (C.1) |
| `units/root.unit-run.ts` | Validation units with journal and rollback (G7); invariants at the end of each unit (A4.a); long units and drains reported (ADR-35) |
| `units/root.unit-failure.ts` | Failures the author cannot recover (G7); capture within a unit (G2) |
| `units/root.delivery.ts` | Deferred delivery, synchronous drain, never reentrant (G5, D8); right to command by trigger (D18) |
| `units/root.admission.ts` | Admission of an occurrence of the host or of an external system (A5.c, C.4); depth bound (D9) |
| `units/root.effects-engagement.ts` | Effects engaged after validation, one engagement report per list, in real order (C.3) |
| `contexts/root.unit-context.ts` | The context of a treatment (A5.a): messages, reservations (C.6), resources, projections, Entity on the unit journal |
| `contexts/root.queries.ts` | Synchronous read-only Queries (G5, A3.g) |
| `structure/root.component-creation.ts` | Creation and attribution of parts (6.5, T7), journaled (C.7) |
| `structure/root.part-materialization.ts` | Materialization of a part in the host document (D12, C.3) |
| `structure/root.host-sources.ts` | Host events admitted in the innermost part (D10), closed-world qualification (C.4) |
| `structure/root.component-destruction.ts` | Bottom-up cascade and restitutions, cancellable exactly (8.5, C.7) |

Next to this folder: `../kernel.capture.ts` (capture by copy and deep freeze,
data only: G2, C.5, A3.d), `../kernel.errors.ts` (`TransportError` codes,
`StartupError`, `InvariantError`, `ManifestError`), `../kernel.error-context.ts`
(`attachContext`, ADR-04), `../kernel.console-report.ts` (`reportToConsole`,
default technical sink of the trace in development, O2) and `../types/`
(component specs, contexts, admissions, trace entries).

```ts
let view!: TComponentHandle;
const root = new Root({ causalBound: 50 });
root.start((context) => {
  context.create({
    name: "cart",
    channel: {
      namespace: "cart",
      events: ["itemAdded"],
      commands: { addItem: (payload, cartContext) => cartContext.emit("itemAdded", payload) }
    }
  });
  view = context.create({
    name: "view",
    locals: {
      click: (_payload, viewContext) =>
        viewContext.trigger(
          "cart",
          "addItem",
          { id: 1 }
        )
    }
  });
});
root.admit(view, { local: "click", payload: {}, admission: { kind: "independent" } });
```

Tests: `tests/unit/kernel/root.test.ts` (M1), `tests/unit/kernel/entity.test.ts` (M2), `tests/unit/kernel/structure.test.ts` (M3), `tests/unit/kernel/host.test.ts` (M4, jsdom), `tests/unit/kernel/permissions.test.ts` (M5, jsdom). Findings and next steps:
[prototype report](../../../../docs/rapports/prototype-noyau-M1-2026-10-31.md).
