/**
 * The client: it starts the same Application on the page rendered by the
 * server. The kernel adopts the prerendered parts (H1) and the Entities start
 * from the state of the server (H5); the cart and the account then restore
 * themselves from the storages of the browser, which the server does not see (C.1).
 */
import { createShop } from "./shop.application";

/** The `<script>` where the server serialised the state of the Entities. */
const element = document.getElementById("bonsai-state");
/** That state, or `null` on a page the server did not render. */
const serverState: Record<string, unknown> | null = element === null
  ? null
  : (JSON.parse(element.textContent ?? "null") as Record<string, unknown> | null);

/** The Application, started on the page as the server left it. */
const shop = createShop(document);
shop.start(serverState === null ? {} : { serverState });
// A mark for the tests and the developer: the application has taken over.
document.documentElement.dataset["bonsai"] = "started";
