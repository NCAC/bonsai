/**
 * Pug AST → intermediate representation of a projection template.
 *
 * The IR splits the template into **fragments**: the root, the body of each
 * `each` (one per item) and each branch of an `if` chain. A fragment has one
 * evaluator: a pure function of its parameters (`$data` and the variables in
 * scope) returning every dynamic value of the fragment as a numbered slot.
 * Mixins are inlined: their parameters become locals of the fragment where
 * they are called, under unique names.
 */
import typescript from "typescript";
import { analyzeExpression, staticValue, type TExpression } from "./expression";
import { error } from "./pug/error";
import type {
  TPugAnyNode,
  TPugAttribute,
  TPugBlockNode,
  TPugMixinNode,
  TPugTagNode
} from "./pug/pug.types";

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
  readonly root: TFragment;
  readonly fragments: TFragment[];
  readonly usesSwitch: boolean;
  readonly usesList: boolean;
};

export type TBuildOptions = { readonly filename: string; readonly src: string };

const KEY_ATTRIBUTES = ["data-item-id", "data-key"] as const;
const ATTRIBUTE_NAME = /^[A-Za-z_][-A-Za-z0-9_.:]*$/;
const TAG_NAME = /^[A-Za-z][-A-Za-z0-9]*$/;
/** Keywords of Pug template inheritance, lexed as tags by the fork: refused rather than rendered. */
const INHERITANCE = new Set(["block", "extends", "append", "prepend"]);
const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: "\"",
  apos: "'",
  nbsp: " "
};

/** Where a source name resolves: a scope variable (renamed) of the current lexical environment. */
type TEnvironment = ReadonlyMap<string, string>;

type TCallerBlock = {
  readonly block: TPugBlockNode | null;
  readonly environment: TEnvironment;
  readonly outer: TCallerBlock | null;
};

type TPending = { parts: ({ text: string } | { expression: string })[] };

type TContext = {
  readonly fragment: TFragment;
  readonly environment: TEnvironment;
  /** Variables available at this point, in order: what a child fragment receives. */
  readonly available: TVariable[];
  readonly mixins: readonly string[];
  readonly caller: TCallerBlock | null;
};

type TPugLoc = { line: number; column?: number | null };

export function buildRepresentation(
  syntaxTree: TPugBlockNode,
  { filename, src: templateSource }: TBuildOptions
): TTemplateRepresentation {
  const fail = (
    code: string,
    message: string,
    at: TPugLoc
  ): never => {
    throw error(
      code,
      message,
      { line: at.line, column: at.column ?? undefined, filename, src: templateSource }
    );
  };

  let counter = 0;
  const unique = (name: string): string => `${name}$${++counter}`;
  let slotCounter = 0;
  const fragments: TFragment[] = [];
  let usesSwitch = false;
  let usesList = false;
  let firstField: { name: string; at: TPugLoc } | null = null;

  const newFragment = (kind: TFragment["kind"], params: TVariable[]): TFragment => {
    const fragment: TFragment = {
      index: fragments.length,
      kind,
      params,
      locals: [],
      slots: [],
      fields: new Set(),
      nodes: [],
      key: null
    };
    fragments.push(fragment);
    return fragment;
  };

  // ── Top level: @data type and mixin definitions ──────────────────────
  let dataType: string | null = null;
  const definitions = new Map<string, TPugMixinNode>();
  for (const node of syntaxTree.nodes) {
    if ((node.type === "Comment" || node.type === "BlockComment") && !node.buffer) {
      const body = node.type === "BlockComment"
        ? [node.val, ...node.block.nodes.map((child) => (child.type === "Text" ? child.val : ""))]
          .join("")
        : node.val;
      const match = /^\s*@data\b([\s\S]*)$/.exec(body);
      if (match === null) continue;
      if (dataType !== null) {
        fail(
          "DUPLICATE_DATA",
          "The template declares its data type twice (//- @data).",
          node
        );
      }
      const type = match[1]!.trim();
      if (type === "") {
        fail(
          "EMPTY_DATA",
          "//- @data needs a TypeScript type, e.g. //- @data import(\"./cart\").TCartData",
          node
        );
      }
      dataType = type;
    } else if (node.type === "Mixin" && !node.call) {
      if (definitions.has(node.name)) {
        fail(
          "DUPLICATE_MIXIN",
          `Mixin "${node.name}" is defined twice.`,
          node
        );
      }
      definitions.set(node.name, node);
    }
  }

  // ── Expressions ──────────────────────────────────────────────────────
  type TCompiled = { code: string; references: Set<string>; fields: Set<string> };
  const compile = (
    source: string,
    context: TContext,
    at: TPugLoc
  ): TCompiled => {
    const expression: TExpression | null = analyzeExpression(source);
    if (expression === null) {
      return fail(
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
        if (firstField === null) firstField = { name, at };
      }
    }
    return { code: expression.rewrite(context.environment), references, fields };
  };
  /** Scope variables and data fields read by each slot. */
  const slotDescriptions = new Map<
    string,
    { references: ReadonlySet<string>; fields: ReadonlySet<string> }
  >();
  const addSlot = (
    context: TContext,
    compiled: { code: string; references?: ReadonlySet<string>; fields: ReadonlySet<string> }
  ): string => {
    const id = `s${slotCounter++}`;
    slotDescriptions.set(id, {
      references: compiled.references ?? new Set(),
      fields: compiled.fields
    });
    context.fragment.slots.push({ id, code: compiled.code });
    for (const field of compiled.fields) context.fragment.fields.add(field);
    return id;
  };

  // ── Text runs ────────────────────────────────────────────────────────
  const decode = (text: string, at: TPugLoc): string => {
    if (/<[A-Za-z!/]/.test(text)) {
      fail(
        "INLINE_HTML",
        "Raw HTML in text is not supported: write the tag in Pug, e.g. #[em text].",
        at
      );
    }
    return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z]+);/g, (whole, name: string) => {
      if (name.startsWith("#x")) return String.fromCodePoint(parseInt(name.slice(2), 16));
      if (name.startsWith("#")) return String.fromCodePoint(parseInt(name.slice(1), 10));
      const value = ENTITIES[name];
      return value ?? fail(
        "ENTITY",
        `Unknown HTML entity ${whole}: write the character itself.`,
        at
      );
    });
  };
  const flush = (
    out: TNode[],
    pending: TPending,
    context: TContext
  ): void => {
    const parts = pending.parts;
    pending.parts = [];
    if (parts.length === 0) return;
    if (parts.every((part) => "text" in part)) {
      const value = parts.map((part) => (part as { text: string }).text).join("");
      if (value !== "") out.push({ kind: "text", value });
      return;
    }
    const code = parts.map((
      part
    ) => ("text" in part ? JSON.stringify(part.text) : `$text(${part.expression})`)).join(" + ");
    out.push({ kind: "dyntext", slot: addSlot(context, { code, fields: new Set() }) });
  };

  // ── Walk ─────────────────────────────────────────────────────────────
  const walk = (
    nodes: readonly TPugAnyNode[],
    context: TContext,
    out: TNode[],
    pending: TPending
  ): void => {
    for (const node of nodes) {
      switch (node.type) {
        case "Text":
          pending.parts.push({ text: decode(node.val, node) });
          break;
        case "Code": {
          if (!node.buffer) {
            fail(
              "CODE",
              "Unbuffered code (- …) is not supported: compute values in select (ADR-26).",
              node
            );
          }
          if (!node.mustEscape) {
            fail(
              "UNESCAPED",
              "Unescaped output (!= or !{}) is not supported: a template projects text, never HTML.",
              node
            );
          }
          const compiled = compile(
            node.val,
            context,
            node
          );
          for (const field of compiled.fields) context.fragment.fields.add(field);
          pending.parts.push({ expression: compiled.code });
          break;
        }
        case "Tag":
          flush(
            out,
            pending,
            context
          );
          out.push(element(node, context));
          break;
        case "Conditional": {
          flush(
            out,
            pending,
            context
          );
          out.push(conditional(node, context));
          break;
        }
        case "Each": {
          flush(
            out,
            pending,
            context
          );
          out.push(list(node, context));
          break;
        }
        case "Mixin":
          if (!node.call) {
            if (
              context.mixins.length > 0 || context.fragment.kind !== "root" ||
              !definitions.has(node.name) || definitions.get(node.name) !== node
            ) {
              fail(
                "NESTED_MIXIN",
                `Mixin "${node.name}" must be defined at the top level of the template.`,
                node
              );
            }
            break;
          }
          mixinCall(
            node,
            context,
            out,
            pending
          );
          break;
        case "MixinBlock": {
          // The parser refuses `block` outside a mixin definition: a caller exists.
          const caller = context.caller!;
          if (caller.block !== null) {
            walk(
              caller.block.nodes,
              { ...context, environment: caller.environment, caller: caller.outer },
              out,
              pending
            );
          }
          break;
        }
        case "Block":
          walk(
            node.nodes,
            context,
            out,
            pending
          );
          break;
        case "Comment":
        case "BlockComment":
          break;
        default:
          fail(
            "UNSUPPORTED",
            `${
              describe(node)
            } is not supported in a Bonsai template (supported: tags, text, =, #{}, if/else, unless, each, mixins).`,
            node as TPugLoc
          );
      }
    }
  };

  const describe = (node: TPugAnyNode): string => {
    switch (node.type) {
      case "Case":
      case "When":
        return "case/when";
      case "While":
        return "while";
      case "InterpolatedTag":
        return "An interpolated tag name (#{…})";
      case "Include":
      case "FileReference":
        return "include";
      default:
        return `Node "${(node as { type: string }).type}"`;
    }
  };

  const element = (node: TPugTagNode, context: TContext): TElement => {
    if (INHERITANCE.has(node.name)) {
      fail(
        "UNSUPPORTED",
        `Template inheritance (${node.name}) is not supported in a Bonsai template: use mixins.`,
        node
      );
    }
    if (node.name === "svg" || node.name === "math") {
      fail(
        "UNSUPPORTED",
        `<${node.name}> needs its XML namespace, which the compiler does not create yet: keep it out of the template.`,
        node
      );
    }
    if (!TAG_NAME.test(node.name)) {
      fail(
        "TAG_NAME",
        `Invalid tag name "${node.name}".`,
        node
      );
    }
    const elementNode: TElement = {
      kind: "element",
      tag: node.name,
      attributes: [],
      dynamicAttributes: [],
      key: null,
      text: null,
      children: [],
      line: node.line
    };
    const classes: string[] = [];
    const seen = new Set<string>();
    for (const attribute of node.attrs as TPugAttribute[]) {
      const value = staticValue(attribute.val as string | boolean);
      if (attribute.name === "class") {
        if (typeof value !== "string") {
          fail(
            "DYNAMIC_CLASS",
            "A class is a stable role, never a state: use a data-* attribute for what changes (data-state=…).",
            attribute
          );
        }
        if (value !== "") classes.push(value as string);
        continue;
      }
      if (!ATTRIBUTE_NAME.test(attribute.name)) {
        fail(
          "ATTRIBUTE_NAME",
          `Invalid attribute name "${attribute.name}".`,
          attribute
        );
      }
      if (seen.has(attribute.name)) {
        fail(
          "DUPLICATE_ATTRIBUTE",
          `Attribute "${attribute.name}" is declared twice.`,
          attribute
        );
      }
      seen.add(attribute.name);
      if (value === undefined) {
        const compiled = compile(
          attribute.val,
          context,
          attribute
        );
        elementNode.dynamicAttributes.push({
          name: attribute.name,
          slot: addSlot(context, compiled)
        });
      } else if (value !== false) {
        elementNode.attributes.push({ name: attribute.name, value: value === true ? true : value });
      }
    }
    if (classes.length > 0) {
      elementNode.attributes.unshift({ name: "class", value: classes.join(" ") });
    }

    const children: TNode[] = [];
    const pending: TPending = { parts: [] };
    walk(
      node.block.nodes,
      context,
      children,
      pending
    );
    flush(
      children,
      pending,
      context
    );
    const only = children.length === 1 ? children[0]! : null;
    if (only !== null && only.kind === "text") elementNode.text = { value: only.value };
    else if (only !== null && only.kind === "dyntext") elementNode.text = { slot: only.slot };
    else {
      checkLists(children);
      elementNode.children.push(...children);
    }
    return elementNode;
  };

  /** A list owns the children of its container: it must be its only content. */
  const checkLists = (children: readonly TNode[]): void => {
    if (children.length <= 1) return;
    const lone = children.find((candidate): candidate is TList => candidate.kind === "list");
    if (lone !== undefined) {
      fail(
        "EACH_NOT_ALONE",
        "An each must be the only content of its parent element: wrap it, or move its siblings out.",
        lone
      );
    }
  };

  const conditional = (
    node: Extract<TPugAnyNode, { type: "Conditional" }>,
    context: TContext
  ): TSwitch => {
    usesSwitch = true;
    const tests: string[] = [];
    const fields = new Set<string>();
    const branches: TFragment[] = [];
    let current: Extract<TPugAnyNode, { type: "Conditional" }> | TPugBlockNode | null = node;
    while (current !== null) {
      const block: TPugBlockNode = current.type === "Conditional" ? current.consequent : current;
      if (current.type === "Conditional") {
        const compiled = compile(
          current.test,
          context,
          current
        );
        for (const field of compiled.fields) fields.add(field);
        tests.push(compiled.code);
      }
      branches.push(fragmentOf(
        "branch",
        block.nodes,
        context,
        [],
        block
      ));
      current = current.type === "Conditional" ? current.alternate : null;
    }
    const hasElse = branches.length > tests.length;
    let code = hasElse ? String(tests.length) : "-1";
    for (let index = tests.length - 1; index >= 0; index--) {
      code = `(${tests[index]}) ? ${index} : ${code}`;
    }
    return {
      kind: "switch",
      id: `i${slotCounter}`,
      slot: addSlot(context, { code, fields }),
      branches
    };
  };

  const list = (node: Extract<TPugAnyNode, { type: "Each" }>, context: TContext): TList => {
    usesList = true;
    if (node.alternate !== null && node.alternate !== undefined) {
      fail(
        "EACH_ELSE",
        "each … else is not supported: use if items.length / else around the list.",
        node
      );
    }
    const source = compile(
      node.obj,
      context,
      node
    );
    const slot = addSlot(context, source);
    const item: TVariable = {
      id: unique(node.val),
      type: `$Item<ReturnType<typeof $e${context.fragment.index}>["${slot}"]>`
    };
    const index: TVariable = { id: unique(node.key ?? "index"), type: "number" };
    const names: [string, string][] = [[node.val, item.id]];
    if (node.key !== null) names.push([node.key, index.id]);
    const body = fragmentOf(
      "item",
      node.block.nodes,
      context,
      [item, index],
      node,
      names
    );
    return {
      kind: "list",
      id: `l${slot.slice(1)}`,
      slot,
      body,
      line: node.line,
      column: node.column ?? 0
    };
  };

  /** Builds a child fragment receiving every variable available here. */
  const fragmentOf = (
    kind: "item" | "branch",
    nodes: readonly TPugAnyNode[],
    context: TContext,
    extra: TVariable[],
    at: TPugLoc,
    names: [string, string][] = []
  ): TFragment => {
    const params = [...context.available, ...extra];
    const fragment = newFragment(kind, params);
    const environment = new Map(context.environment);
    for (const [name, id] of names) environment.set(name, id);
    const child: TContext = {
      fragment,
      environment: environment,
      available: [...params],
      mixins: context.mixins,
      caller: context.caller
    };
    const pending: TPending = { parts: [] };
    walk(
      nodes,
      child,
      fragment.nodes,
      pending
    );
    flush(
      fragment.nodes,
      pending,
      child
    );
    if (kind === "branch") {
      const nested = fragment.nodes.find((candidate): candidate is TList =>
        candidate.kind === "list"
      );
      if (nested !== undefined) {
        fail(
          "EACH_IN_BRANCH",
          "An each directly under if/else needs a parent element: wrap it.",
          nested
        );
      }
    } else {
      const root = fragment.nodes[0];
      if (fragment.nodes.length !== 1 || root === undefined || root.kind !== "element") {
        fail(
          "EACH_SINGLE_ROOT",
          "The body of an each must be exactly one element, the item root.",
          at
        );
      }
      fragment.key = keyOf(
        root as TElement,
        fragment,
        extra[1]!.id,
        at
      );
    }
    return fragment;
  };

  const keyOf = (
    root: TElement,
    fragment: TFragment,
    indexId: string,
    at: TPugLoc
  ): TKey => {
    const keyAttribute = KEY_ATTRIBUTES.find((name) =>
      root.dynamicAttributes.some((dynamic) => dynamic.name === name)
    );
    if (keyAttribute === undefined) {
      const fixed = root.attributes.some((attribute) =>
        (KEY_ATTRIBUTES as readonly string[]).includes(attribute.name)
      );
      fail(
        "EACH_KEY",
        fixed
          ? "The key of an item must depend on the item: data-item-id=item.id, not a constant."
          : "List item requires a key for reconciliation: add data-item-id=… (or data-key=…) on the item root.",
        { line: root.line, column: at.column }
      );
    }
    const keyBinding = root.dynamicAttributes.find((dynamic) => dynamic.name === keyAttribute)!;
    root.dynamicAttributes.splice(root.dynamicAttributes.indexOf(keyBinding), 1);
    root.key = keyBinding;
    const code = fragment.slots.find((slot) => slot.id === keyBinding.slot)!.code;
    // Locals the key depends on, transitively; the key never depends on the index.
    const slotDescription = slotDescriptions.get(keyBinding.slot)!;
    const needed = new Set<string>();
    const visit = (id: string): void => {
      if (needed.has(id)) return;
      if (id === indexId) {
        fail(
          "KEY_USES_INDEX",
          "The key of an item cannot depend on its index: use a stable property of the item.",
          { line: root.line }
        );
      }
      const local = fragment.locals.find((local) => local.id === id);
      if (local === undefined) return;
      needed.add(id);
      for (const reference of local.references) visit(reference);
    };
    for (const reference of slotDescription.references) visit(reference);
    const locals = fragment.locals.filter((local) => needed.has(local.id));
    const fields = new Set(slotDescription.fields);
    for (const local of locals) for (const field of local.fields) fields.add(field);
    return { attribute: keyAttribute, code, locals, fields };
  };

  const mixinCall = (
    node: TPugMixinNode,
    context: TContext,
    out: TNode[],
    pending: TPending
  ): void => {
    const definition = definitions.get(node.name);
    if (definition === undefined) {
      return fail(
        "UNKNOWN_MIXIN",
        `Unknown mixin "${node.name}".`,
        node
      );
    }
    if (context.mixins.includes(node.name)) {
      fail(
        "RECURSIVE_MIXIN",
        `Mixin "${node.name}" calls itself: recursion is not supported.`,
        node
      );
    }
    if (node.attrs.length > 0) {
      fail(
        "MIXIN_ATTRIBUTES",
        "Attributes on a mixin call (+m()(…)) are not supported: pass them as arguments.",
        node
      );
    }
    const params = mixinParams(definition);
    const args = mixinArguments(node);
    if (args.length > params.length) {
      fail(
        "MIXIN_ARGUMENTS",
        `Mixin "${node.name}" takes ${params.length} argument(s), ${args.length} given.`,
        node
      );
    }
    const environment = new Map<string, string>();
    const available = [...context.available];
    params.forEach((parameter, index) => {
      const argument = args[index];
      const compiled = argument === undefined
        ? { code: "undefined", references: new Set<string>(), fields: new Set<string>() }
        : compile(
          argument,
          context,
          node
        );
      const id = unique(parameter);
      context.fragment.locals.push({
        id,
        code: compiled.code,
        references: compiled.references,
        fields: compiled.fields
      });
      for (const field of compiled.fields) context.fragment.fields.add(field);
      environment.set(parameter, id);
      available.push({ id, type: `ReturnType<typeof $e${context.fragment.index}>["${id}"]` });
    });
    const inner: TContext = {
      fragment: context.fragment,
      environment: environment,
      available,
      mixins: [...context.mixins, node.name],
      caller: { block: node.block ?? null, environment: context.environment, outer: context.caller }
    };
    walk(
      definition.block.nodes,
      inner,
      out,
      pending
    );
  };

  const mixinParams = (definition: TPugMixinNode): string[] => {
    const raw = (definition.args ?? "").trim();
    if (raw === "") return [];
    const names = raw.split(",").map((entry) => entry.trim());
    for (const name of names) {
      if (!/^[A-Za-z_$][\w$]*$/.test(name)) {
        fail(
          "MIXIN_PARAMS",
          `Mixin "${definition.name}": parameters must be plain names (no default, no rest): "${name}".`,
          definition
        );
      }
    }
    return names;
  };

  const mixinArguments = (node: TPugMixinNode): string[] => {
    const raw = (node.args ?? "").trim();
    if (raw === "") return [];
    const call = splitArguments(raw);
    if (call === null) {
      return fail(
        "EXPRESSION",
        `Invalid mixin arguments: ${raw}`,
        node
      );
    }
    return call;
  };

  // ── Root ─────────────────────────────────────────────────────────────
  const root = newFragment("root", []);
  const rootContext: TContext = {
    fragment: root,
    environment: new Map(),
    available: [],
    mixins: [],
    caller: null
  };
  const pending: TPending = { parts: [] };
  walk(
    syntaxTree.nodes,
    rootContext,
    root.nodes,
    pending
  );
  flush(
    root.nodes,
    pending,
    rootContext
  );
  checkLists(root.nodes);

  if (dataType === null && firstField !== null) {
    const { name, at } = firstField as { name: string; at: TPugLoc };
    fail(
      "NO_DATA_TYPE",
      `The template reads "${name}" but declares no data type: add //- @data <type> at the top.`,
      at
    );
  }
  return { dataType, root, fragments, usesSwitch, usesList };
}

/** Arguments of a call `f(<raw>)`, as source texts; `null` if it does not parse. */
function splitArguments(raw: string): string[] | null {
  const text = `f(${raw}\n);`;
  const file = typescript.createSourceFile(
    "args.ts",
    text,
    typescript.ScriptTarget.Latest,
    true,
    typescript.ScriptKind.TS
  );
  const diagnostics =
    (file as unknown as { parseDiagnostics: readonly typescript.Diagnostic[] }).parseDiagnostics;
  const statement = file.statements[0];
  if (
    diagnostics.length > 0 || file.statements.length !== 1 || statement === undefined ||
    !typescript.isExpressionStatement(statement)
  ) return null;
  const call = statement.expression;
  if (!typescript.isCallExpression(call)) return null;
  return call.arguments.map((argument) => text.slice(argument.getStart(), argument.getEnd()));
}
