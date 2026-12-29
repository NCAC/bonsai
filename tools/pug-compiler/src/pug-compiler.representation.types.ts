/** Types of the intermediate representation of a projection template (see representation/pug-compiler.representation.ts). */

/** Variable of the template scope, under its unique generated name. */
export type TVariable = { readonly id: string; readonly type: string };

/** Mixin parameter, computed by the evaluator of the fragment where the mixin is called. */
export type TLocal = {
  readonly id: string;
  readonly code: string;
  readonly references: ReadonlySet<string>;
  readonly fields: ReadonlySet<string>;
};

/** Dynamic value of a fragment, `s<n>` in the result of its evaluator. */
export type TSlot = { readonly id: string; readonly code: string };

export type TAttribute = { readonly name: string; readonly value: string | true };
export type TDynamicAttribute = { readonly name: string; readonly slot: string };

export type TElement = {
  readonly kind: "element";
  readonly tag: string;
  readonly attributes: TAttribute[];
  readonly dynamicAttributes: TDynamicAttribute[];
  /** Attribute carrying the key of an item root: set at creation, never projected. */
  key: TDynamicAttribute | null;
  /** Content made of text only: projected as `textContent`. */
  text: { readonly value: string } | { readonly slot: string } | null;
  readonly children: TNode[];
  readonly line: number;
};
export type TText = { readonly kind: "text"; readonly value: string };
export type TDynamicText = { readonly kind: "dyntext"; readonly slot: string };
export type TSwitch = {
  readonly kind: "switch";
  readonly id: string;
  readonly slot: string;
  readonly branches: TFragment[];
};
export type TList = {
  readonly kind: "list";
  readonly id: string;
  readonly slot: string;
  readonly body: TFragment;
  readonly line: number;
  readonly column: number;
};
export type TNode = TElement | TText | TDynamicText | TSwitch | TList;

export type TKey = {
  readonly attribute: string;
  readonly code: string;
  readonly locals: TLocal[];
  readonly fields: ReadonlySet<string>;
};

export type TFragment = {
  readonly index: number;
  readonly kind: "root" | "item" | "branch";
  /** Variables received from the enclosing fragment (plus item and index for an item). */
  readonly params: TVariable[];
  readonly locals: TLocal[];
  readonly slots: TSlot[];
  readonly fields: Set<string>;
  readonly nodes: TNode[];
  /** For an item fragment: key of the item, computed without the index. */
  key: TKey | null;
};

export type TTemplateRepresentation = {
  /** TypeScript type of the template data, from `//- @data <type>`; `null` when absent. */
  readonly dataType: string | null;
  /** Module the generated code imports the runtime from, from `//- @runtime <module>`; `null` when absent. */
  readonly runtime: string | null;
  readonly root: TFragment;
  readonly fragments: TFragment[];
  readonly usesSwitch: boolean;
  readonly usesList: boolean;
};

export type TBuildOptions = { readonly filename: string; readonly src: string };
