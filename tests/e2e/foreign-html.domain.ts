/**
 * Gate of ADR-46 — the domain: the fields of an edit form, whose HTML another
 * server has already rendered.
 */

import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

/** A field of the form, as the domain knows it. */
export type TField = {
  readonly id: string;
  readonly type: "text" | "media";
  readonly value: string;
};

/** The Channel: edit or remove a field; the list of the fields. */
export type TFieldsChannel = {
  commands: { edit: { id: string; value: string }; remove: { id: string } };
  events: { changed: { id: string; value: string }; removed: { id: string } };
  queries: { list: { params: null; result: readonly TField[] } };
};

/** The state: the fields, in their order. */
type TFieldsState = { fields: TField[] };

/** The Entity of the fields. */
export class FieldsEntity extends Entity<TFieldsState, "fields:edit" | "fields:remove"> {
  protected defineInitialState(): TFieldsState {
    return { fields: [] };
  }
}

/** The fields depend on no other Feature. */
const fieldsDependencies = {} as const satisfies TFeatureDependencies;
type TFieldsDependencies = typeof fieldsDependencies;
/** What a handler of the Feature receives. */
type TFieldsContext = TFeatureContext<TFieldsChannel, FieldsEntity, TFieldsDependencies>;

/** The fields of the form: edited and removed through Commands. */
export class FieldsFeature
  extends Feature<FieldsEntity, TFieldsChannel, "fields", TFieldsDependencies>
  implements TFeatureCallbacks<TFieldsChannel, FieldsEntity, TFieldsDependencies>
{
  static readonly channel: TChannelToken<TFieldsChannel, "fields"> = {
    namespace: "fields",
    events: ["changed", "removed"]
  };
  get dependencies() {
    return fieldsDependencies;
  }
  protected get Entity() {
    return FieldsEntity;
  }

  onEditCommand({ id, value }: { id: string; value: string }, context: TFieldsContext): void {
    context.mutate("fields:edit", (draft) => {
      const field = draft.fields.find((each) => each.id === id);
      if (field !== undefined) field.value = value;
    });
    context.emit("changed", { id, value });
  }

  onRemoveCommand({ id }: { id: string }, context: TFieldsContext): void {
    context.mutate("fields:remove", (draft) => {
      draft.fields = draft.fields.filter((each) => each.id !== id);
    });
    context.emit("removed", { id });
  }

  onListQuery(): readonly TField[] {
    return this.entity.state.fields;
  }
}
