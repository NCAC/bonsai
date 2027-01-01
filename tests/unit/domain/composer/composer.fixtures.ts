/** Fixtures shared by the tests of tests/unit/domain/composer/. */
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import { type TCausalContext, type TChannelToken } from "@bonsai/kernel";
import { type TViewContract, View } from "@bonsai/view";
import { beforeEach, it } from "@jest/globals";
import { drive } from "../../../helpers/drive";

// ─── Domain: an ordered list of names, with a "variant" per name ────────────

export type TRow = { id: string; variant: string };
export class ListEntity extends Entity<{ rows: TRow[] }, "list:setRows"> {
  protected defineInitialState() {
    return { rows: [{ id: "a", variant: "x" }, { id: "b", variant: "x" }] };
  }
}
export type TListChannel = {
  commands: { setRows: TRow[]; setRowsTwice: TRow[] };
  events: { rowsChanged: null };
  queries: { rows: { params: null; result: TRow[] } };
};
export const listFeatureDependencies = {} as const satisfies TFeatureDependencies;

export type TListFeatureDependencies = typeof listFeatureDependencies;

export class ListFeature extends Feature<ListEntity, TListChannel, "list", TListFeatureDependencies>
  implements TFeatureCallbacks<TListChannel, ListEntity, TListFeatureDependencies>
{
  static readonly channel: TChannelToken<TListChannel, "list"> = {
    namespace: "list",
    events: ["rowsChanged"]
  };
  get dependencies() {
    return listFeatureDependencies;
  }
  protected get Entity() {
    return ListEntity;
  }
  onSetRowsCommand(rows: TRow[], context: TFeatureContext<TListChannel, ListEntity>): void {
    context.mutate("list:setRows", (draft) => {
      draft.rows = rows;
    });
    context.emit("rowsChanged", null);
  }
  /** Two Events in one unit: both are reserved before the first is delivered (C.6). */
  onSetRowsTwiceCommand(rows: TRow[], context: TFeatureContext<TListChannel, ListEntity>): void {
    context.mutate("list:setRows", (draft) => {
      draft.rows = rows;
    });
    context.emit("rowsChanged", null);
    context.emit("rowsChanged", null);
  }
  onRowsQuery(): TRow[] {
    return this.entity.state.rows;
  }
}

// ─── Views: one element per row, marked with the variant it was created with ─

export type TRowContract = TViewContract<
  Record<string, never>,
  Record<string, never>,
  Readonly<Record<string, string>>
>;
export const created: string[] = [];
export class RowView extends View<TRowContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
  get markup() {
    return "row";
  }
}

export class OtherView extends RowView {
  override get markup() {
    if (scenario.failOther) throw new Error("other cannot render");
    return "other";
  }
}

export const features = {
  list: { feature: ListFeature, listens: ["rowsChanged"] as const, queries: ["rows"] as const }
};
type TFeatures = typeof features;
export const views = { row: RowView, other: OtherView };
type TViews = typeof views;
export type TSlotContract = TComposerContract<TFeatures, TViews>;
/** What the next composition does: set by a test, reset by the beforeEach. failOther: creating an OtherView fails inside the Composer's unit (C.1). */
export const scenario: {
  failOther: boolean;
  viewOf: (row: TRow) => "row" | "other";
  paramsOf: (row: TRow) => Record<string, string>;
} = {
  failOther: false,
  viewOf: () => "row",
  paramsOf: (row) => ({ variant: row.variant })
};
export const causes: TCausalContext[] = [];
export class ListComposer extends Composer<TSlotContract> {
  get features() {
    return features;
  }
  get views() {
    return views;
  }
  resolve(context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
    causes.push(context.cause);
    return context.query("list:rows", null).map((row) => ({
      view: scenario.viewOf(row),
      key: row.id,
      params: scenario.paramsOf(row)
    }));
  }
}
export class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: ListComposer } } as const;
  }
}

export const setup = () => drive({ list: ListFeature }, { foundation: Page, document });
export const parts = () =>
  Array.from(document.querySelectorAll("#main > [data-bonsai-part]")) as HTMLElement[];
export const keys = () => parts().map((element) => element.getAttribute("data-bonsai-part"));
