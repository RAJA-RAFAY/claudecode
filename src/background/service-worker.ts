/* =============================================================================
   Background worker
   ---------------------------------------------------------------------------
   Deliberately tiny. GlassOS has no content script, no alarms, no polling and
   no network traffic of its own. Everything the user sees is driven by the
   pages themselves. This worker exists only to wire up the three things that
   must be handled outside a page: first-run setup, the side-panel behaviour,
   and a context-menu entry.

   The same file is bundled for both targets; Chromium loads it as a module
   service worker, Firefox as an event-page module script.
   ========================================================================== */

/// <reference lib="webworker" />

type Api = typeof chrome;
const api: Api | undefined =
  (globalThis as unknown as { browser?: Api; chrome?: Api }).browser?.runtime?.id
    ? (globalThis as unknown as { browser: Api }).browser
    : (globalThis as unknown as { chrome?: Api }).chrome;

const MENU_ID = 'glassos-open-settings';

function openOptions(): void {
  if (api?.runtime?.openOptionsPage) void api.runtime.openOptionsPage();
}

api?.runtime?.onInstalled?.addListener((details) => {
  // Chromium only: make the toolbar icon open the side panel when the popup is
  // dismissed. Guarded by feature detection because Firefox has no such API.
  const panel = (api as unknown as {
    sidePanel?: { setPanelBehavior?: (o: { openPanelOnActionClick: boolean }) => Promise<void> };
  }).sidePanel;
  panel?.setPanelBehavior?.({ openPanelOnActionClick: false }).catch(() => undefined);

  api.contextMenus?.create(
    {
      id: MENU_ID,
      title: 'GlassOS settings',
      contexts: ['action'],
    },
    // Swallow the duplicate-id error that an update fires on an existing menu.
    () => void api.runtime.lastError,
  );

  // Show what the extension actually does the first time it is installed,
  // rather than silently taking over the new tab with no explanation.
  if (details.reason === 'install') openOptions();
});

api?.contextMenus?.onClicked?.addListener((info) => {
  if (info.menuItemId === MENU_ID) openOptions();
});

export {};
