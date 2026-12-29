import type { TComposerClass } from "@bonsai/composer";

/** A slot of the admitted element and the Composer that receives its content. */
export type TSlotDeclaration = {
  /** CSS selector matching exactly one element inside the admitted element. */
  readonly slot: string;
  readonly composer: TComposerClass;
};

/** Slots by key. The key names the portion; it must be unique. */
export type TFoundationSlots = Readonly<Record<string, TSlotDeclaration>>;

/** Options the Application gives when it creates the Foundation. */
export type TFoundationOptions = {
  /** CSS selector of the element admitted by the Foundation. Default `body`. */
  readonly anchor?: string;
};
