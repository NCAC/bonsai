import { DESCRIBE, describeComponent, type TComponentDeclaration } from "@bonsai/kernel";
import type { TFoundationOptions, TFoundationSlots } from "./foundation.slots.types";

/**
 * Foundation — the root of the presentation (D3): it admits the body of the
 * document and declares its slots, each given to a Composer.
 */
export abstract class Foundation {
  /**
   * Declares the Foundation's slots — Composer §1.3.
   *
   * @example
   *   get composers() {
   *     return { main: { slot: "[data-slot='main']", composer: MainComposer } } as const;
   *   }
   */
  abstract get composers(): TFoundationSlots;

  /** @internal Description given to the kernel by the Application. */
  [DESCRIBE](options?: TFoundationOptions): TComponentDeclaration {
    return {
      name: this.constructor.name,
      // 11.1, D3: the Foundation belongs to the user interface.
      ui: true,
      init: (context) => {
        const anchor = context.admitDistributable(options?.anchor ?? "body");
        for (const [key, { slot, composer }] of Object.entries(this.composers)) {
          const ComposerClass = composer as unknown as new () => object;
          context.create(describeComponent(new ComposerClass()), {
            part: { resource: anchor, portion: key, host: slot }
          });
        }
      }
    };
  }
}
