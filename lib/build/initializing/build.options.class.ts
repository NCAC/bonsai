import { Logger } from "@build/monitoring/build.logger.class";
import minimist from "minimist";
import * as v from "valibot";

/**
 * Validation schema of the build options
 */
export const buildOptionsSchema = v.object({
  watch: v.optional(v.boolean(), true),
  clean: v.optional(v.boolean(), false),
  forceRebuild: v.optional(v.boolean(), false),
  verbose: v.optional(v.boolean(), false),
  silent: v.optional(v.boolean(), false),
  useCache: v.optional(v.boolean(), true),
  clearCache: v.optional(v.boolean(), false)
});

/**
 * The build options, as the schema types them
 */
type TBuildOptionsSchema = typeof buildOptionsSchema;
export type TBuildOptions = v.InferOutput<TBuildOptionsSchema>;

/**
 * The build options, parsed once from the command line
 */
export class BuildOptions {
  private static instance: BuildOptions;
  private options: TBuildOptions;
  private logger: Logger;

  /**
   * Private constructor of the singleton
   */
  private constructor() {
    this.logger = Logger.me();
    this.options = this.parseCommandLineArgs();
  }

  /**
   * Returns the instance of the build options
   */
  public static me(): BuildOptions {
    if (!BuildOptions.instance) {
      BuildOptions.instance = new BuildOptions();
    }
    return BuildOptions.instance;
  }

  /**
   * Parses the arguments of the command line
   */
  private parseCommandLineArgs(): TBuildOptions {
    const args = minimist(process.argv.slice(2));

    // Arguments converted into valid options
    const rawOptions: Partial<TBuildOptions> = {
      watch: args.hasOwnProperty("no-watch") ? !args["no-watch"] : true,
      clean: args.clean || false,
      forceRebuild: args["force-rebuild"] || false,
      verbose: args.verbose || false,
      silent: args.silent || false,
      useCache: args.hasOwnProperty("no-cache") ? !args["no-cache"] : true,
      clearCache: args["clear-cache"] || false
    };

    try {
      // Validation against the schema
      const validatedOptions = v.parse(buildOptionsSchema, rawOptions);

      if (validatedOptions.silent && validatedOptions.verbose) {
        this.logger.warn(
          "Les options silent et verbose sont mutuellement exclusives. silent sera ignoré."
        );
        validatedOptions.silent = false;
      }

      this.logger.info("Options de build validées:");

      return validatedOptions;
    } catch (error) {
      this.logger.error(
        "Erreur lors de la validation des options de build:",
        error
      );
      // On error, the default options
      return v.parse(buildOptionsSchema, {});
    }
  }

  /**
   * Returns every build option
   */
  public get all(): TBuildOptions {
    return this.options;
  }

  /**
   * Updates the build options
   */
  public update(newOptions: Partial<TBuildOptions>): void {
    try {
      this.options = v.parse(buildOptionsSchema, {
        ...this.options,
        ...newOptions
      });
    } catch (error) {
      this.logger.error(
        "Erreur lors de la mise à jour des options de build:",
        error
      );
    }
  }

  /**
   * Shows a summary of the build options
   */
  public displaySummary(): void {
    this.logger.info("=== Options de build ===");

    // The other options
    if (this.options.clean) {
      this.logger.info("Nettoyage préalable: Activé");
    }
    if (this.options.forceRebuild) {
      this.logger.info("Reconstruction forcée: Activée");
    }
    if (this.options.verbose) {
      this.logger.info("Mode verbeux: Activé");
    }
    if (!this.options.useCache) {
      this.logger.info("Cache: Désactivé");
    }
    if (this.options.clearCache) {
      this.logger.info("Vidage du cache: Activé");
    }

    // Watching the files
    this.logger.info(
      `Surveillance des fichiers pour rebuild: ${this.options.watch ? "Activée" : "Désactivée"}`
    );
  }
}
