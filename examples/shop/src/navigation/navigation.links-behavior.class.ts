/**
 * Les liens internes, pour toutes les Views : un clic sur un `a[data-link]`
 * devient une navigation du routeur, et le chargement de la page par le
 * navigateur est annulé (D20). Sans JavaScript, le même lien charge la page
 * rendue par le serveur : il reste un vrai lien.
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
  ui
} from "@bonsai/core";

const linkFeatures = {
  router: {
    feature: RouterFeature,
    listens: [] as const,
    triggers: ["navigate"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const linkUi = {
  link: ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"], data: ["link"] })
} satisfies TUIContract;

type TLinksContract = TBehaviorContract<typeof linkFeatures, typeof linkUi>;

export class LinksBehavior extends Behavior<TLinksContract>
  implements TBehaviorCallbacks<TLinksContract>
{
  get features() {
    return linkFeatures;
  }
  get uiEvents() {
    return linkUi;
  }
  get uiElements() {
    return { link: "a[data-link]" };
  }
  onLinkClick(fact: TFact<"link">, context: TFactContext<TLinksContract>): void {
    const location = fact.data.link;
    if (location !== null) context.trigger("router:navigate", { location, mode: "push" });
  }
}
