/**
 * One problem reported by a schema, as Standard Schema v1 describes it: a
 * message, and the path to the faulty value when it is not the whole state.
 */
export type TSchemaIssue = {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
};

/** Result of a validation: the value, or the problems found (Standard Schema v1). */
export type TSchemaResult =
  | { readonly value: unknown; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<TSchemaIssue> };

/**
 * Schema of an Entity state (ADR-11): the Standard Schema v1 interface, which
 * Valibot implements, so the framework does not depend on Valibot.
 *
 * Its input and output types must both be `TStructure`: a schema that
 * transforms (`v.transform()` changing the type, a default in `v.optional()`,
 * a coercion) or that diverges from the state type does not compile (I63).
 *
 * @example
 *   const cartSchema = v.object({ total: v.pipe(v.number(), v.minValue(0)) });
 *   override get schema(): TEntitySchema<TCartState> { return cartSchema; }
 */
export type TEntitySchema<TStructure> = {
  readonly "~standard": {
    readonly validate: (value: unknown) => TSchemaResult | Promise<TSchemaResult>;
    readonly types?: { readonly input: TStructure; readonly output: TStructure } | undefined;
  };
};
