/**
 * The internal links, for every View: a click on an `a[data-link]` becomes a
 * navigation of the router, and the loading of the page by the browser is
 * cancelled (D20). Without JavaScript, the same link loads the page rendered by
 * the server: it stays a real link.
 */
import {
  Behavior,
  RouterFeature,
  type TBehaviorCallbacks,
  type TBehaviorContract,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TUIElements,
  ui
} from "@bonsai/core";

// ─── 1. Features: what the links trigger ───────────────────────────────────

/** The router, to navigate. */
const linkFeatures = {
  router: {
    feature: RouterFeature,
    listens: [] as const,
    triggers: ["navigate"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TLinkFeatures = typeof linkFeatures;

// ─── 2. UI: the links the Behavior listens to ──────────────────────────────

const linkUi = {
  /** Any internal link; its address is its `data-link`, and the default loading is cancelled. */
  link: ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"], data: ["link"] })
} satisfies TUIContract;
type TLinkUi = typeof linkUi;

// ─── 3. Elements ───────────────────────────────────────────────────────────

/** Every link marked as internal, in the View that carries the Behavior. */
const linkElements = { link: "a[data-link]" } satisfies TUIElements<TLinkUi>;

// ─── 4. Contract ───────────────────────────────────────────────────────────

type TLinksContract = TBehaviorContract<TLinkFeatures, TLinkUi>;

// ─── 5. The Behavior ───────────────────────────────────────────────────────

/** Each click pushes a new entry in the history. */
export class LinksBehavior extends Behavior<TLinksContract>
  implements TBehaviorCallbacks<TLinksContract>
{
  // Declarations
  get features() {
    return linkFeatures;
  }
  get uiEvents() {
    return linkUi;
  }
  get uiElements() {
    return linkElements;
  }

  // Facts of the host
  onLinkClick(fact: TFact<"link">, context: TFactContext<TLinksContract>): void {
    const location = fact.data.link;
    if (location !== null) context.trigger("router:navigate", { location, mode: "push" });
  }
}
