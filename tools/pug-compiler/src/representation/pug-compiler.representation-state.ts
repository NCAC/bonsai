/**
 * State of one build of the representation, and the primitives every step
 * shares: failing at a source position, unique names, fragments and slots,
 * compilation of the expressions.
 */
import { analyzeExpression, type TExpression } from "../pug-compiler.expression";
import type { TBuildOptions, TFragment, TVariable } from "../pug-compiler.representation.types";
import { error } from "../pug/error";
import type { TPugBlockNode, TPugMixinNode } from "../pug/pug.types";

/** Where a source name resolves: a scope variable (renamed) of the current lexical environment. */
export type TEnvironment = ReadonlyMap<string, string>;

export type TCallerBlock = {
  readonly block: TPugBlockNode | null;
  readonly environment: TEnvironment;
  readonly outer: TCallerBlock | null;
};

/** Text and expressions read but not yet turned into a node. */
export type TPending = { parts: ({ text: string } | { expression: string })[] };

export type TPugLoc = { line: number; column?: number | null };

export type TCompiled = { code: string; references: Set<string>; fields: Set<string> };

export type TContext = {
  readonly state: TRepresentationState;
  readonly fragment: TFragment;
  readonly environment: TEnvironment;
  /** Variables available at this point, in order: what a child fragment receives. */
  readonly available: TVariable[];
  readonly mixins: readonly string[];
  readonly caller: TCallerBlock | null;
};

export type TRepresentationState = {
  readonly fail: (
    code: string,
    message: string,
    at: TPugLoc
  ) => never;
  /** `name` made unique in the template: `name$1`, `name$2`… */
  readonly unique: (name: string) => string;
  readonly newFragment: (kind: TFragment["kind"], params: TVariable[]) => TFragment;
  readonly compile: (
    source: string,
    context: TContext,
    at: TPugLoc
  ) => TCompiled;
  readonly addSlot: (
    context: TContext,
    compiled: { code: string; references?: ReadonlySet<string>; fields: ReadonlySet<string> }
  ) => string;
  readonly fragments: TFragment[];
  /** Mixin definitions of the template, by name. */
  readonly definitions: Map<string, TPugMixinNode>;
  /** Scope variables and data fields read by each slot. */
  readonly slotDescriptions: Map<
    string,
    { references: ReadonlySet<string>; fields: ReadonlySet<string> }
  >;
  /** Number of the next slot. */
  readonly nextSlot: () => number;
  usesSwitch: boolean;
  usesList: boolean;
  /** First data field read, reported when the template declares no data type. */
  firstField: { name: string; at: TPugLoc } | null;
};

export function createRepresentationState(
  { filename, src: templateSource }: TBuildOptions
): TRepresentationState {
  let counter = 0;
  let slotCounter = 0;
  const state: TRepresentationState = {
    fail: (
      code,
      message,
      at
    ) => {
      throw error(
        code,
        message,
        { line: at.line, column: at.column ?? undefined, filename, src: templateSource }
      );
    },
    unique: (name) => `${name}$${++counter}`,
    newFragment: (kind, params) => {
      const fragment: TFragment = {
        index: state.fragments.length,
        kind,
        params,
        locals: [],
        slots: [],
        fields: new Set(),
        nodes: [],
        key: null
      };
      state.fragments.push(fragment);
      return fragment;
    },
    compile: (
      source,
      context,
      at
    ) => {
      const expression: TExpression | null = analyzeExpression(source);
      if (expression === null) {
        return state.fail(
          "EXPRESSION",
          `Invalid JavaScript expression: ${source}`,
          at
        );
      }
      const references = new Set<string>();
      const fields = new Set<string>();
      for (const name of expression.free) {
        const renamed = context.environment.get(name);
        if (renamed !== undefined) references.add(renamed);
        else {
          fields.add(name);
          if (state.firstField === null) state.firstField = { name, at };
        }
      }
      return { code: expression.rewrite(context.environment), references, fields };
    },
    addSlot: (context, compiled) => {
      const id = `s${slotCounter++}`;
      state.slotDescriptions.set(id, {
        references: compiled.references ?? new Set(),
        fields: compiled.fields
      });
      context.fragment.slots.push({ id, code: compiled.code });
      for (const field of compiled.fields) context.fragment.fields.add(field);
      return id;
    },
    fragments: [],
    definitions: new Map(),
    slotDescriptions: new Map(),
    nextSlot: () => slotCounter,
    usesSwitch: false,
    usesList: false,
    firstField: null
  };
  return state;
}
