/**
 * Test — the `listen` of an adapter's description admits absent treatments:
 * a namespace or an Event left `undefined` subscribes to nothing.
 *
 * @jest-environment jsdom
 */

import {
  ScopedAdapter,
  type TAdapterChannel,
  type TAdapterDescription,
  type TAdapterHost
} from "@bonsai/host";
import { afterEach, describe, expect, it } from "@jest/globals";
import { builtin } from "../../../../packages/host/src/adapter/adapter.builtin";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive, type TDrive } from "../../../helpers/drive";
import { CounterFeature } from "../view/view.fixtures";

type TQuietChannel = TAdapterChannel<{
  readonly commands: Readonly<Record<never, never>>;
  readonly events: { readonly heard: { readonly count: number } };
  readonly queries: Readonly<Record<never, never>>;
}, null>;
const quietDependencies = { listens: [CounterFeature.channel] } as const;
type TQuietDependencies = typeof quietDependencies;
type TQuietDescription = TAdapterDescription<
  "domain",
  TQuietChannel,
  null,
  TQuietDependencies,
  null
>;

/** An adapter of the catalogue, as the fixture is, whose `listen` is given by the test. */
function quietAdapter(listen: TQuietDescription["listen"]) {
  return builtin(
    class QuietAdapter extends ScopedAdapter<
      "domain",
      TQuietChannel,
      null,
      null,
      TQuietDependencies,
      Readonly<Record<never, never>>
    > {
      static override readonly category = "quiet";
      static override readonly part = "domain";
      static override perimeter(): string {
        return "quiet";
      }
      get dependencies(): TQuietDependencies {
        return quietDependencies;
      }
      protected describe(_host: TAdapterHost<Readonly<Record<never, never>>>): TQuietDescription {
        return {
          read: () => null,
          initial: () => null,
          refresh: { react: () => undefined, refreshed: () => null },
          events: { heard: true },
          operations: {},
          queries: {},
          listen
        };
      }
    }
  );
}

let current: TDrive | null = null;
afterEach(() => {
  current?.application.stop();
  current = null;
});

describe("An adapter's listen with absent treatments", () => {
  it.each([
    ["a namespace left undefined", { counter: undefined }],
    ["an Event left undefined", { counter: { countChanged: undefined } }]
  ])("%s subscribes to nothing, and the adapter starts", (_case, listen) => {
    resetDOM();
    current = drive(
      { counter: CounterFeature },
      { document, adapters: [quietAdapter(listen).scope("quiet", {})], listen: [] }
    );
    current.send(
      "counter",
      "increment",
      null
    );
    expect(current.ask("counter", "count")).toBe(1);
    expect(current.failures()).toEqual([]);
  });
});
