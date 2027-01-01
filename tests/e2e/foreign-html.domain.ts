/**
 * Gate de l'ADR-46 — le domaine : les champs d'un formulaire d'édition, dont
 * un autre serveur a déjà rendu le HTML.
 */

import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

export type TField = {
  readonly id: string;
  readonly type: "text" | "media";
  readonly value: string;
};

export type TFieldsChannel = {
  commands: { edit: { id: string; value: string }; remove: { id: string } };
  events: { changed: { id: string; value: string }; removed: { id: string } };
  queries: { list: { params: null; result: readonly TField[] } };
};

type TFieldsState = { fields: TField[] };

export class FieldsEntity extends Entity<TFieldsState, "fields:edit" | "fields:remove"> {
  protected defineInitialState(): TFieldsState {
    return { fields: [] };
  }
}

const fieldsDependencies = {} as const satisfies TFeatureDependencies;
type TFieldsContext = TFeatureContext<TFieldsChannel, FieldsEntity, typeof fieldsDependencies>;

export class FieldsFeature
  extends Feature<FieldsEntity, TFieldsChannel, "fields", typeof fieldsDependencies>
  implements TFeatureCallbacks<TFieldsChannel, FieldsEntity, typeof fieldsDependencies>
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
