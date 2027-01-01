import { builtin } from "../adapter/adapter.builtin";
import { StorageAdapter } from "./storage.adapter.class";

/**
 * LocalStorageAdapter — the local storage of the host, one instance per key
 * prefix (sheet `docs/adaptateurs/stockage-local.md`, ADR-37). Shared by the documents of the
 * same origin, kept after the window is closed.
 *
 * ```ts
 * export const cartStorage = LocalStorageAdapter.entries<TCartEntries>()
 *   .scope("cartStorage", { prefix: "cart:" });
 * ```
 */
export class LocalStorageAdapter extends StorageAdapter {
  static override readonly category = "localStorage";
  static override readonly area = "localStorage";
}

/**
 * SessionStorageAdapter — the session storage of the host, one instance per
 * key prefix (sheet `docs/adaptateurs/stockage-session.md`, ADR-37). Kept for the session of
 * the window only.
 */
export class SessionStorageAdapter extends StorageAdapter {
  static override readonly category = "sessionStorage";
  static override readonly area = "sessionStorage";
}

builtin(LocalStorageAdapter);
builtin(SessionStorageAdapter);
