// 2. External dependencies
import chalk from "chalk";
import prettyHrTime from "pretty-hrtime";

/**
 * Supported log levels
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

/**
 * Logger: the single place where the build writes its logs
 */
export class Logger {
  private static instance: Logger;
  private currentLogLevel: LogLevel = LogLevel.INFO;
  private startTime: [number, number] | null = null;

  /**
   * Private constructor of the singleton
   */
  private constructor() {}

  /**
   * Returns the instance of the logger
   */
  public static me(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Sets the log level
   */
  public setLogLevel(level: LogLevel): void {
    this.currentLogLevel = level;
  }

  /**
   * Starts the timer that measures the execution time
   */
  public startTimer(): void {
    this.startTime = process.hrtime();
  }

  /**
   * Returns the time elapsed since the timer started
   */
  public getElapsedTime(): string {
    if (!this.startTime) {
      return "Timer not started";
    }
    return prettyHrTime(process.hrtime(this.startTime));
  }

  /**
   * Logs at the debug level
   */
  public debug(message: string): void {
    if (this.currentLogLevel <= LogLevel.DEBUG) {
      console.log(chalk.gray(`[DEBUG] ${message}`));
    }
  }

  /**
   * Logs at the info level
   */
  public info(message: string): void {
    if (this.currentLogLevel <= LogLevel.INFO) {
      console.log(chalk.blue(`[INFO] ${message}`));
    }
  }

  /**
   * Logs at the warn level
   */
  public warn(message: string): void {
    if (this.currentLogLevel <= LogLevel.WARN) {
      console.log(chalk.yellow(`[WARN] ${message}`));
    }
  }

  /**
   * Logs at the error level
   */
  public error(message: string, error?: unknown): void {
    if (this.currentLogLevel <= LogLevel.ERROR) {
      console.error(chalk.red(`[ERROR] ${message}`));
      if (error) {
        if (error instanceof Error) {
          console.error(chalk.red(error.stack || error.message));
        } else {
          console.error(chalk.red(String(error)));
        }
      }
    }
  }

  /**
   * Logs a success (always shown)
   */
  public success(message: string): void {
    console.log(chalk.green(`[SUCCESS] ${message}`));
  }

  /**
   * Logs a progress, with its percentage
   */
  public progress(
    current: number,
    total: number,
    message: string
  ): void {
    if (this.currentLogLevel <= LogLevel.INFO) {
      const percentage = Math.round((current / total) * 100);
      console.log(
        chalk.cyan(`[${percentage}%] ${message} (${current}/${total})`)
      );
    }
  }
}
