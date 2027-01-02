import type { TAdapterToken } from "@bonsai/kernel";
import { builtin } from "../adapter/adapter.builtin";
import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import type { TNoAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification } from "../adapter/adapter.description";
import type {
  TAdapterDescription,
  TAdapterReaction,
  TNotificationClassification
} from "../adapter/adapter.description.types";

/**
 * What the environment adapter knows of the user's preferences (sheet
 * `docs/adaptateurs/environnement.md`): preferred languages, normalized; time zone and regional
 * format, `null` when the host does not give them.
 */
export type TEnvironmentReading = {
  readonly languages: readonly string[];
  readonly timeZone: string | null;
  readonly locale: string | null;
};

/**
 * The Channel of the environment adapter.
 *
 *   - Commands: `refresh` (common trunk) only — the only way to read the time
 *     zone and the regional format again: the host notifies no change of them.
 *   - Queries: `languages`, `timeZone`, `locale` — the integrated observation only.
 *   - Events: `languagesChanged`, `refreshed`, `failed`.
 */
export type TEnvironmentChannel = TAdapterChannel<{
  readonly commands: Readonly<Record<never, never>>;
  readonly events: {
    readonly languagesChanged: {
      readonly languages: readonly string[];
      readonly classification: TNotificationClassification;
    };
  };
  readonly queries: {
    readonly languages: { readonly params: null; readonly result: readonly string[] };
    readonly timeZone: { readonly params: null; readonly result: string | null };
    readonly locale: { readonly params: null; readonly result: string | null };
  };
}, TEnvironmentReading>;

type TEnvironmentReaction = TAdapterReaction<
  "domain",
  TEnvironmentChannel,
  TEnvironmentReading,
  TNoAdapterDependencies
>;

/**
 * EnvironmentAdapter — languages, time zone and regional format of the user
 * (sheet `docs/adaptateurs/environnement.md`, ADR-38). An adapter of the domain, one per root.
 *
 * No operation of the model changes them: by the closed world (C.4), a
 * `languagechange` notification is an independent fact. Its only extension
 * point normalizes the language tags (rubric 19).
 */
export class EnvironmentAdapter extends Adapter<
  "domain",
  TEnvironmentChannel,
  TEnvironmentReading,
  TEnvironmentReading,
  TNoAdapterDependencies,
  Readonly<Record<never, never>>
> {
  static override readonly category = "environment";
  static override readonly part = "domain";
  static override readonly channel: TAdapterToken<TEnvironmentChannel, "environment", "domain"> =
    Object.freeze({
      namespace: "environment",
      part: "domain"
    });

  get dependencies(): TNoAdapterDependencies {
    return {};
  }

  /**
   * Extension point: a language tag of the host, normalized — `null` drops it.
   * By default, the canonical form of BCP 47 (`en-us` → `en-US`); an invalid
   * tag is dropped.
   */
  protected normalizeLanguage(tag: string): string | null {
    try {
      return Intl.getCanonicalLocales(tag)[0]!; // one valid tag gives one canonical tag
    } catch {
      return null;
    }
  }

  protected describe(
    host: TAdapterHost<Readonly<Record<never, never>>>
  ): TAdapterDescription<
    "domain",
    TEnvironmentChannel,
    TEnvironmentReading,
    TNoAdapterDependencies,
    TEnvironmentReading,
    "languagechange"
  > {
    const { navigator } = host.window;
    const languages = (): readonly string[] => {
      const declared = navigator.languages.length > 0 ? navigator.languages : [navigator.language];
      const normalized: string[] = [];
      for (const tag of declared) {
        const language = this.normalizeLanguage(tag);
        if (language !== null && !normalized.includes(language)) normalized.push(language);
      }
      return Object.freeze(normalized);
    };
    const read = (): TEnvironmentReading => {
      const options = Intl.DateTimeFormat().resolvedOptions();
      return Object.freeze({
        languages: languages(),
        timeZone: options.timeZone ?? null,
        locale: options.locale ?? null
      });
    };
    return {
      read,
      initial: (reading) => reading,
      refresh: {
        react: (reading, reaction) => reaction.observe(reading),
        refreshed: (reading) => reading
      },
      events: { languagesChanged: true },
      notifications: {
        languagechange: notification<TEnvironmentReaction, readonly string[]>({
          target: "window",
          type: "languagechange",
          origin: "closed-world",
          capture: languages,
          react: (
            now,
            reaction,
            classification
          ) => {
            reaction.observe(Object.freeze({ ...reaction.observation, languages: now }));
            reaction.emit("languagesChanged", { languages: now, classification });
          }
        })
      },
      operations: {},
      queries: {
        languages: (observation) => observation.languages,
        timeZone: (observation) => observation.timeZone,
        locale: (observation) => observation.locale
      }
    };
  }
}

builtin(EnvironmentAdapter);
