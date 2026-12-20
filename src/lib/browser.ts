/* =============================================================================
   Browser abstraction layer
   ---------------------------------------------------------------------------
   Chrome, Brave, Opera and Firefox expose overlapping but not identical
   extension APIs. Everything GlassOS touches goes through this module, which
   feature-detects rather than sniffing the browser name, and degrades to a
   usable no-op (or to localStorage / generated artwork) when an API is absent.

   It is also safe to import from a plain web page with no extension APIs at
   all, which is what makes `npm run dev` work.
   ========================================================================== */

type AnyApi = typeof chrome;

/** `browser` on Firefox, `chrome` on Chromium, `undefined` on the open web. */
export const api: AnyApi | undefined = (() => {
  const g = globalThis as unknown as { browser?: AnyApi; chrome?: AnyApi };
  // Firefox exposes both; its `browser` namespace is the promise-based one.
  if (g.browser?.runtime?.id) return g.browser;
  if (g.chrome?.runtime?.id) return g.chrome;
  return undefined;
})();

export const isExtension = Boolean(api?.runtime?.id);

/** True on Gecko, detected by an API only Firefox ships. */
export const isFirefox = Boolean(
  (globalThis as unknown as { browser?: { runtime?: { getBrowserInfo?: unknown } } }).browser
    ?.runtime?.getBrowserInfo,
);

export const has = {
  storage: () => Boolean(api?.storage?.local),
  topSites: () => Boolean(api?.topSites?.get),
  bookmarks: () => Boolean(api?.bookmarks?.getRecent),
  history: () => Boolean(api?.history?.search),
  permissions: () => Boolean(api?.permissions?.request),
  sidePanel: () => Boolean((api as unknown as { sidePanel?: unknown })?.sidePanel),
  sidebarAction: () => Boolean((api as unknown as { sidebarAction?: unknown })?.sidebarAction),
  favicons: () => Boolean(api?.runtime?.getURL) && !isFirefox,
};

/* ---------------------------------------------------------------------------
   Permissions
   GlassOS ships with `storage` only. Anything that reads user data is an
   optional permission, requested from a click and revocable from Settings.
   -------------------------------------------------------------------------*/
/**
 * Splits a list into API permissions and match patterns. Chromium wants the
 * two under different keys; Firefox accepts origins under either. Sorting
 * them here means callers can just pass whatever they need.
 */
function split(items: string[]): chrome.permissions.Permissions {
  const origins = items.filter((p) => p.includes('://'));
  const permissions = items.filter((p) => !p.includes('://'));
  return {
    ...(permissions.length ? { permissions } : {}),
    ...(origins.length ? { origins } : {}),
  };
}

export async function hasPermission(items: string[]): Promise<boolean> {
  if (!api?.permissions?.contains) return false;
  try {
    return await api.permissions.contains(split(items));
  } catch {
    return false;
  }
}

export async function requestPermission(items: string[]): Promise<boolean> {
  if (!api?.permissions?.request) return false;
  try {
    return await api.permissions.request(split(items));
  } catch {
    return false;
  }
}

export async function revokePermission(items: string[]): Promise<boolean> {
  if (!api?.permissions?.remove) return false;
  try {
    return await api.permissions.remove(split(items));
  } catch {
    return false;
  }
}

/* ---------------------------------------------------------------------------
   Data reads: each returns [] when the permission has not been granted.
   -------------------------------------------------------------------------*/
export interface LinkItem {
  title: string;
  url: string;
  visitCount?: number;
  lastVisit?: number;
  id?: string;
}

export async function getTopSites(limit = 12): Promise<LinkItem[]> {
  if (!has.topSites()) return [];
  try {
    const sites = await api!.topSites.get();
    return sites.slice(0, limit).map((s) => ({ title: s.title || hostOf(s.url), url: s.url }));
  } catch {
    return [];
  }
}

export async function getRecentBookmarks(limit = 20): Promise<LinkItem[]> {
  if (!has.bookmarks()) return [];
  try {
    const items = await api!.bookmarks.getRecent(limit);
    return items
      .filter((b) => b.url)
      .map((b) => ({ id: b.id, title: b.title || hostOf(b.url!), url: b.url! }));
  } catch {
    return [];
  }
}

export async function getBookmarkTree(): Promise<chrome.bookmarks.BookmarkTreeNode[]> {
  if (!api?.bookmarks?.getTree) return [];
  try {
    return await api.bookmarks.getTree();
  } catch {
    return [];
  }
}

export async function searchHistory(query: string, limit = 20): Promise<LinkItem[]> {
  if (!has.history()) return [];
  try {
    const items = await api!.history.search({
      text: query,
      maxResults: limit,
      startTime: Date.now() - 1000 * 60 * 60 * 24 * 90,
    });
    return items
      .filter((h) => h.url)
      .map((h) => ({
        title: h.title || hostOf(h.url!),
        url: h.url!,
        visitCount: h.visitCount,
        lastVisit: h.lastVisitTime,
      }));
  } catch {
    return [];
  }
}

/* ---------------------------------------------------------------------------
   Navigation and surfaces
   -------------------------------------------------------------------------*/
export function openUrl(url: string, newTab = false): void {
  if (!url) return;
  if (newTab) {
    if (api?.tabs?.create) void api.tabs.create({ url });
    else window.open(url, '_blank', 'noopener');
    return;
  }
  window.location.href = url;
}

export function openOptions(): void {
  if (api?.runtime?.openOptionsPage) void api.runtime.openOptionsPage();
  else window.open('/options.html', '_blank', 'noopener');
}

/** Opens the side panel (Chromium) or sidebar (Firefox) if either exists. */
export async function openSidePanel(): Promise<boolean> {
  const sidebar = (api as unknown as { sidebarAction?: { open: () => Promise<void> } })
    ?.sidebarAction;
  if (sidebar?.open) {
    try {
      await sidebar.open();
      return true;
    } catch {
      /* Firefox requires a user gesture; fall through. */
    }
  }
  const panel = (api as unknown as {
    sidePanel?: { open: (o: { windowId?: number; tabId?: number }) => Promise<void> };
  })?.sidePanel;
  if (panel?.open) {
    try {
      const win = await api!.windows.getCurrent();
      await panel.open({ windowId: win.id });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/* ---------------------------------------------------------------------------
   Favicons
   Chromium can serve the browser's own cached favicon through the `favicon`
   permission, which keeps the request local. Firefox has no equivalent, so
   GlassOS draws a letter tile instead of calling a third-party favicon
   service, so no page the user visits is ever leaked to another server.
   -------------------------------------------------------------------------*/

/** Whether this browser could serve cached favicons if the user allows it. */
export const faviconsPossible = (): boolean => has.favicons();

/**
 * The extension-local favicon URL for a page, or null when unavailable.
 *
 * `granted` is passed in from the settings store rather than probed here: the
 * permission check is asynchronous and this is called during render.
 */
export function faviconUrl(pageUrl: string, granted: boolean, size = 64): string | null {
  if (!granted || !has.favicons() || !api?.runtime?.getURL) return null;
  try {
    const u = new URL(api.runtime.getURL('/_favicon/'));
    u.searchParams.set('pageUrl', pageUrl);
    u.searchParams.set('size', String(size));
    return u.toString();
  } catch {
    return null;
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Deterministic hue from a string, so a site keeps the same tile colour. */
export function hueOf(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) % 360;
  return h;
}
