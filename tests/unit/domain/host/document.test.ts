/**
 * Test — the document adapter (sheet `docs/adaptateurs/document.md`, ADR-37): title, metadata
 * and attributes of the root element, global shortcuts (D10), projections of
 * the domain (A4.d).
 *
 * @jest-environment jsdom
 */

import { Entity } from "@bonsai/entity";
import { Feature, type TFeatureCallbacks, type TFeatureContext } from "@bonsai/feature";
import { DocumentAdapter, documentProjections } from "@bonsai/host";
import type { TChannelToken } from "@bonsai/kernel";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";
type TDriveType = typeof drive;

// ─── A small domain: a cart that counts its items ───────────────────────────

class CartEntity extends Entity<{ count: number }, "cart:addItem"> {
  protected defineInitialState() {
    return { count: 0 };
  }
}
type TCartChannel = {
  commands: { addItem: null };
  events: { itemAdded: { count: number } };
  queries: { count: { params: null; result: number } };
};
class CartFeature extends Feature<CartEntity, TCartChannel, "cart">
  implements TFeatureCallbacks<TCartChannel, CartEntity>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["itemAdded"]
  };
  get dependencies() {
    return {};
  }
  protected get Entity() {
    return CartEntity;
  }
  onAddItemCommand(_payload: null, context: TFeatureContext<TCartChannel, CartEntity>): void {
    context.mutate("cart:addItem", (draft) => {
      draft.count += 1;
    });
    context.emit("itemAdded", { count: this.entity.state.count });
  }
  onCountQuery(): number {
    return this.entity.state.count;
  }
}

/** The application's document: its title projects the cart (A4.d, B.5). */
class ShopDocument extends DocumentAdapter {
  protected override get projections() {
    return documentProjections({
      dependencies: { listens: [CartFeature.channel], queries: [CartFeature.channel] },
      on: {
        cart: {
          itemAdded: (_payload, document) => {
            const count = document.query(
              CartFeature.channel,
              "count",
              null
            );
            document.setTitle(`(${count}) Mon panier`);
          }
        }
      }
    });
  }
}

const listened = ["shortcut", "projectionResult", "refreshed", "failed"].map((event) => ({
  namespace: "document",
  event
}));

let current: TDrive | null = null;
const start = (
  adapter: NonNullable<Parameters<TDriveType>[1]>["adapters"] = [DocumentAdapter],
  features: Record<string, unknown> = {}
): TDrive => {
  current = drive(features as never, { document, adapters: adapter, listen: listened });
  return current;
};
const events = (driver: TDrive, event: string): unknown[] =>
  driver.received.filter((message) => message.event === event).map((message) => message.payload);
const press = (init: KeyboardEventInit): boolean =>
  !document.dispatchEvent(
    new window.KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })
  );
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(((error as { cause?: Error }).cause ?? (error as Error)).message);
  }
  return "";
};

describe("Document adapter (ADR-37)", () => {
  beforeEach(() => {
    document.head.innerHTML = `<meta name="description" content="A shop">`;
    document.title = "Shop";
    document.documentElement.setAttribute("lang", "en");
    document.body.innerHTML = "";
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("reads the title, the metadata and the attributes of the root element at creation", () => {
    const driver = start();
    expect(driver.ask(
      "document",
      "title",
      null
    )).toBe("Shop");
    expect(driver.ask(
      "document",
      "meta",
      { name: "description" }
    )).toBe("A shop");
    expect(driver.ask(
      "document",
      "meta",
      { name: "robots" }
    )).toBeNull();
    expect(driver.ask(
      "document",
      "rootAttribute",
      { name: "lang" }
    )).toBe("en");
    expect(driver.ask(
      "document",
      "rootAttribute",
      { name: "dir" }
    )).toBeNull();
  });

  it("writes the title after validation, then announces what it wrote", () => {
    const driver = start();
    driver.send(
      "document",
      "setTitle",
      { title: "Cart" }
    );
    expect(document.title).toBe("Cart");
    expect(driver.ask(
      "document",
      "title",
      null
    )).toBe("Cart");
    expect(events(driver, "projectionResult")).toEqual([{
      operation: "setTitle",
      name: null,
      value: "Cart"
    }]);
  });

  it("creates, updates and removes a metadata; sets the language of the root element", () => {
    const driver = start();
    driver.send(
      "document",
      "setMeta",
      { name: "robots", content: "noindex" }
    );
    driver.send(
      "document",
      "setMeta",
      { name: "description", content: "Your cart" }
    );
    expect(document.head.querySelector<HTMLMetaElement>("meta[name=robots]")!.content).toBe(
      "noindex"
    );
    driver.send(
      "document",
      "setMeta",
      { name: "robots", content: null }
    );
    expect(document.head.querySelector("meta[name=robots]")).toBeNull();
    expect(driver.ask(
      "document",
      "meta",
      { name: "description" }
    )).toBe("Your cart");
    driver.send(
      "document",
      "setRootAttribute",
      { name: "lang", value: "fr" }
    );
    driver.send(
      "document",
      "setRootAttribute",
      { name: "dir", value: "ltr" }
    );
    driver.send(
      "document",
      "setRootAttribute",
      { name: "dir", value: null }
    );
    expect(document.documentElement.getAttribute("lang")).toBe("fr");
    expect(document.documentElement.hasAttribute("dir")).toBe(false);
    expect(driver.ask(
      "document",
      "rootAttribute",
      { name: "lang" }
    )).toBe("fr");
  });

  it("a metadata without a name fails the unit that asks for it (G7)", () => {
    const driver = start();
    driver.send(
      "document",
      "setMeta",
      { name: " ", content: "x" }
    );
    expect(String(driver.failures()[0]!.error)).toMatch(/needs a name/);
  });

  it("a declared shortcut is admitted as an independent fact, with its sequence (D10)", () => {
    const driver = start([
      DocumentAdapter.with({
        shortcuts: { search: "Mod+K", close: { keys: "Escape", cancelDefault: true } }
      })
    ]);
    expect(press({ key: "k", ctrlKey: true })).toBe(false);
    press({ key: "K", ctrlKey: true });
    expect(press({ key: "Escape" })).toBe(true); // its default action is cancelled, by declaration
    press({ key: "k" }); // not declared: a fact of the part where it occurs, not of the document
    document.dispatchEvent(new window.Event("keydown")); // no key at all: not a shortcut
    expect(events(driver, "shortcut")).toEqual([
      { name: "search", sequence: 1, classification: "independent" },
      { name: "search", sequence: 2, classification: "independent" },
      { name: "close", sequence: 3, classification: "independent" }
    ]);
  });

  it("an invalid or repeated shortcut is refused at startup", () => {
    expect(refusal(() => start([DocumentAdapter.with({ shortcuts: { odd: "Hyper+K" } })]))).toMatch(
      /The shortcut "odd" \("Hyper\+K"\) is invalid: "hyper" is not a modifier/
    );
    expect(refusal(() => start([DocumentAdapter.with({ shortcuts: { empty: "Ctrl+" } })]))).toMatch(
      /The shortcut "empty" \("Ctrl\+"\) is invalid: it has no key/
    );
    expect(
      refusal(() => start([DocumentAdapter.with({ shortcuts: { a: "Ctrl+K", b: "ctrl+k" } })]))
    ).toMatch(
      /The shortcuts "a" and "b" declare the same keys/
    );
  });

  it("projects an Event of the domain onto the title (A4.d)", () => {
    const driver = start([ShopDocument], { cart: CartFeature });
    driver.send(
      "cart",
      "addItem",
      null
    );
    driver.send(
      "cart",
      "addItem",
      null
    );
    expect(document.title).toBe("(2) Mon panier");
    expect(driver.ask(
      "document",
      "title",
      null
    )).toBe("(2) Mon panier");
  });

  it("the projections declare the Channels of the document: a missing Feature is refused at startup (I70)", () => {
    expect(refusal(() => start([ShopDocument]))).toMatch(
      /Adapter "document" declares unknown channel "cart"/
    );
  });

  it("a projection of a Channel it does not listen to is refused at startup (D16)", () => {
    class Careless extends DocumentAdapter {
      protected override get projections() {
        return {
          dependencies: { queries: [CartFeature.channel] },
          on: { cart: { itemAdded: () => undefined } }
        } as never;
      }
    }
    expect(refusal(() => start([Careless], { cart: CartFeature }))).toMatch(
      /Careless projects Events of "cart" without listening to it/
    );
  });

  it("projects the state of the domain once started, then relays a declared shortcut (D10, D18)", () => {
    class KeyboardShop extends DocumentAdapter {
      protected override get projections() {
        return documentProjections({
          dependencies: { queries: [CartFeature.channel], triggers: [CartFeature.channel] },
          started: (document) => {
            document.setMeta(
              "cart-count",
              String(document.query(
                CartFeature.channel,
                "count",
                null
              ))
            );
            document.setRootAttribute("data-cart", "ready");
          },
          shortcuts: {
            add: (document) =>
              document.trigger(
                CartFeature.channel,
                "addItem",
                null
              )
          },
          on: {}
        });
      }
    }
    const driver = start([KeyboardShop.with({ shortcuts: { add: "Mod+Enter" } })], {
      cart: CartFeature
    });
    expect(driver.ask(
      "document",
      "meta",
      { name: "cart-count" }
    )).toBe("0");
    expect(document.documentElement.getAttribute("data-cart")).toBe("ready");
    press({ key: "Enter", ctrlKey: true });
    expect(driver.ask(
      "cart",
      "count",
      null
    )).toBe(1);
  });

  it("relaying a shortcut the parameters do not declare is refused at startup", () => {
    class Unbound extends DocumentAdapter {
      protected override get projections() {
        return { dependencies: {}, on: {}, shortcuts: { save: () => undefined } } as never;
      }
    }
    expect(refusal(() => start([Unbound]))).toMatch(
      /Unbound relays the shortcut "save", which its parameters do not declare/
    );
  });

  it("refresh reads the host again", () => {
    const driver = start();
    document.title = "Changed elsewhere";
    driver.send(
      "document",
      "refresh",
      null
    );
    expect(driver.ask(
      "document",
      "title",
      null
    )).toBe("Changed elsewhere");
    expect(events(driver, "refreshed")).toHaveLength(1);
  });
});
