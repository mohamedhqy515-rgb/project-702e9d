// The only place the offline service worker is registered. It never registers in dev or in
// Lovable previews, where a worker would keep serving stale pages; there it removes any old one.
const SW_URL = "/sw.js";
const PROJECT_ID = "09c95716-255d-4360-8825-31050df1aa54";
const PREVIEW_DOMAINS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const EDITOR_DOMAINS = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];
// Pages saved for offline use as soon as the worker is ready, plus whichever page is open.
const OFFLINE_PAGES = ["/", "/subjects", "/timer"];

function isPreviewHost(hostname: string): boolean {
  const label = hostname.split(".")[0] ?? "";
  if (PREVIEW_DOMAINS.some((d) => hostname.endsWith(d))) {
    if (PREVIEW_LABEL.test(label) || label === `project--${PROJECT_ID}-dev`) return true;
  }
  return EDITOR_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`));
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppWorkers(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((r) => {
        const script = r.active?.scriptURL ?? r.waiting?.scriptURL ?? r.installing?.scriptURL ?? "";
        return script !== "" && new URL(script).pathname === SW_URL;
      })
      .map((r) => r.unregister()),
  );
}

export async function setupOfflineSupport(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const refused =
      !import.meta.env.PROD ||
      inIframe() ||
      isPreviewHost(window.location.hostname.toLowerCase()) ||
      new URLSearchParams(window.location.search).get("sw") === "off";
    if (refused) {
      await unregisterAppWorkers();
      return;
    }

    await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    const registration = await navigator.serviceWorker.ready;
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    const pages = new Set([...OFFLINE_PAGES, window.location.pathname]);
    for (const page of pages) {
      if (page.startsWith("/~oauth") || (await cache.match(page))) continue;
      await cache.add(page).catch(() => undefined);
    }
  } catch {
    // Offline support is optional: the app keeps working online without it.
  }
}
