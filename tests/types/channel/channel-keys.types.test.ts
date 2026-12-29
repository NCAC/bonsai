/**
 * Type test — I103: the keys of the Commands, Events and Queries of a
 * Channel are flat camelCase, letters only. A Feature whose Channel breaks the
 * rule does not compile.
 *
 * @jest-environment node
 */

import { Entity } from "@bonsai/entity";
import { Feature } from "@bonsai/feature";
import { describe, expect, it } from "@jest/globals";

class NoteEntity extends Entity<{ text: string }, "note:write"> {
  protected defineInitialState() {
    return { text: "" };
  }
}

type TValidChannel = {
  commands: { addItem: null };
  events: { itemAdded: null };
  queries: { itemCount: { params: null; result: number } };
};
abstract class ValidFeature extends Feature<NoteEntity, TValidChannel, "note"> {}

type TSnakeCommand = { commands: { add_item: null }; events: {}; queries: {} };
// @ts-expect-error — "add_item" is not camelCase (I103).
abstract class SnakeCommand extends Feature<NoteEntity, TSnakeCommand, "note"> {}

type TDigitEvent = { commands: {}; events: { itemAdded2: null }; queries: {} };
// @ts-expect-error — a digit is not a letter (I103).
abstract class DigitEvent extends Feature<NoteEntity, TDigitEvent, "note"> {}

type TCapitalQuery = {
  commands: {};
  events: {};
  queries: { Count: { params: null; result: number } };
};
// @ts-expect-error — a key starts with a lowercase letter (I103).
abstract class CapitalQuery extends Feature<NoteEntity, TCapitalQuery, "note"> {}

describe("I103 — keys of a Channel in flat camelCase", () => {
  it("a Channel of camelCase keys compiles; snake_case, digits and capitals do not", () => {
    expect([ValidFeature, SnakeCommand, DigitEvent, CapitalQuery]).toHaveLength(4);
  });
});
