/**
 * Test — app.devTools at the edges (ADR-40): before start, failing
 * listeners, snapshots that are not JSON, a restoration that removes a key.
 */

import { Application } from "@bonsai/application";
import { Entity } from "@bonsai/entity";
import { Feature, type TFeatureCallbacks, type TFeatureContext } from "@bonsai/feature";
import type { TChannelToken, TTraceEntry } from "@bonsai/kernel";
import { afterEach, describe, expect, it } from "@jest/globals";

type TNotesState = Record<string, string>;
class NotesEntity extends Entity<TNotesState, "notes:write"> {
  protected defineInitialState(): TNotesState {
    return { draft: "", title: "" };
  }
}
type TNotesChannel = {
  commands: { write: { key: string; text: string } };
  events: Record<never, never>;
  queries: Record<never, never>;
};
class NotesFeature extends Feature<NotesEntity, TNotesChannel, "notes">
  implements TFeatureCallbacks<TNotesChannel, NotesEntity>
{
  static readonly channel: TChannelToken<TNotesChannel, "notes"> = {
    namespace: "notes",
    events: []
  };
  get dependencies() {
    return {};
  }
  protected get Entity() {
    return NotesEntity;
  }
  onWriteCommand(
    { key, text }: { key: string; text: string },
    context: TFeatureContext<TNotesChannel, NotesEntity>
  ): void {
    context.mutate("notes:write", (draft) => {
      draft[key] = text;
    });
  }
}

let application: Application<any> | null = null;
const create = (onTrace: ((entry: TTraceEntry) => void) | null = null): Application<any> => {
  application = new Application({ features: { notes: NotesFeature }, devTools: true, onTrace });
  return application;
};
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(error);
  }
  return "";
};

afterEach(() => {
  application?.stop();
  application = null;
});

describe("app.devTools at the edges (ADR-40)", () => {
  it("needs a started Application", () => {
    const app = create();
    expect(refusal(() => app.devTools!.getSnapshot())).toMatch(/NOT_STARTED/);
  });

  it("a listener that throws changes nothing, for the others nor for onTrace", () => {
    const sink: TTraceEntry[] = [];
    const app = create((entry) => sink.push(entry));
    const received: TTraceEntry[] = [];
    app.devTools!.onTrace(() => {
      throw new Error("listener");
    });
    app.devTools!.onTrace((entry) => received.push(entry));
    app.start();
    app.devTools!.restoreSnapshot({ entities: { notes: { draft: "hello", title: "" } } });
    expect(received.length).toBeGreaterThan(0);
    expect(received).toEqual(sink);
  });

  it("getErrors without a code gives every failed unit", () => {
    const app = create();
    app.start();
    const owner = app.root!.inspect().ownerOf("notes")!;
    // A restoration admitted without the checks of restoreSnapshot: its unit fails, and is undone (G7).
    app.root!.admit(owner, {
      local: "bonsai.restoreEntity",
      payload: null,
      admission: { kind: "unknown" }
    });
    expect(app.devTools!.getErrors()).toHaveLength(1);
    expect(app.devTools!.getErrors()[0]!.owner).toBe("notes");
    expect(app.devTools!.getSnapshot().entities["notes"]).toEqual({ draft: "", title: "" });
  });

  it("refuses a snapshot without entities, or whose state is not JSON", () => {
    const app = create();
    app.start();
    const devTools = app.devTools!;
    expect(refusal(() => devTools.restoreSnapshot({} as never))).toMatch(/it has no `entities`/);
    expect(refusal(() => devTools.restoreSnapshot({ entities: { notes: { draft: 1n } } }))).toMatch(
      /the state of "notes" is not JSON/
    );
    expect(refusal(() => devTools.restoreSnapshot({ entities: { notes: () => undefined } })))
      .toMatch(
        /the state of "notes" is not JSON/
      );
  });

  it("a refused snapshot keeps the error that caused the refusal (standard `cause`)", () => {
    const app = create();
    app.start();
    let error: unknown;
    try {
      app.devTools!.restoreSnapshot({ entities: { notes: { draft: 1n } } });
    } catch (caught) {
      error = caught;
    }
    expect((error as { code: string }).code).toBe("INVALID_SNAPSHOT");
    expect((error as { cause: unknown }).cause).toBeInstanceOf(TypeError);
  });

  it("a restoration removes the keys the snapshot does not have, and keeps the equal ones", () => {
    const app = create();
    app.start();
    app.devTools!.restoreSnapshot({ entities: { notes: { draft: "" } } });
    expect(app.devTools!.getSnapshot().entities["notes"]).toEqual({ draft: "" });
  });
});
