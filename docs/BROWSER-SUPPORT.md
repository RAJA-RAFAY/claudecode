# Browser support

One codebase, two packages. Differences are handled by feature detection in
`src/lib/browser.ts` and by `scripts/finalize.mjs`, which specialises the shared
manifest per target. Nothing anywhere branches on the browser's *name* except
one Firefox check that exists because the capability it guards has no detectable
API (see below).

| | Chrome | Brave | Opera | Edge / Vivaldi / Arc | Firefox |
| --- | --- | --- | --- | --- | --- |
| Package | `dist/chrome` | `dist/chrome` | `dist/chrome` | `dist/chrome` | `dist/firefox` |
| Minimum version | 114 | 1.52 | 100 | Chromium 114+ | 115 |
| New tab override | Yes | Yes | Yes¹ | Yes | Yes |
| Toolbar popup | Yes | Yes | Yes | Yes | Yes |
| Side panel | Yes | Yes | Yes | Yes | Yes, as a sidebar |
| Settings window | Yes | Yes | Yes | Yes | Yes |
| Cached favicons | Yes² | Yes² | Yes² | Yes² | No³ |
| Weather | Yes | Yes | Yes | Yes | Yes |
| Search suggestions | Yes | Yes | Yes | Yes | Yes |
| `backdrop-filter` | Yes | Yes | Yes | Yes | Yes (103+) |

¹ Opera needs *Settings → Advanced → Browser → "Allow extensions to replace the
Start page"* switched on first.

² Behind the optional `favicon` permission.

³ Firefox has no local favicon API. GlassOS draws a tinted monogram rather than
calling a third-party favicon service, which would hand that service a list of
your sites.

## The differences, concretely

### Background script

Chromium gets `background.service_worker` with `type: "module"`. Firefox gets
`background.scripts` with no `type`: the bundled worker contains no `import` or
`export`, so it loads as a classic script, which avoids depending on ES-module
background support that arrived late in Gecko.

### Side panel vs sidebar

Chromium: `sidePanel` permission, `side_panel.default_path`, opened with
`chrome.sidePanel.open({ windowId })`.

Firefox: `sidebar_action`, opened with `browser.sidebarAction.open()`, which
must be called from a user gesture.

`openSidePanel()` tries whichever exists and returns `false` if neither does, so
the buttons that call it simply do not appear where it is unsupported.

### Optional origins

Chromium MV3 wants optional match patterns under `optional_host_permissions`.
Firefox only understands that key from version 127, but has always accepted
match patterns inside `optional_permissions`. The Firefox build folds them into
`optional_permissions`, which keeps the floor at the first Firefox with usable
MV3 support rather than at 127.

`hasPermission` / `requestPermission` in the adapter sort a flat list into
`permissions` and `origins` for whichever shape the browser expects, so callers
pass one array and never think about it.

### `favicon`

A Chromium-only permission. Firefox rejects the whole manifest if it is present,
so the Firefox build strips it from `optional_permissions`.

### The one name check

`isFirefox` tests for `browser.runtime.getBrowserInfo`, a function only Gecko
ships. It gates exactly one thing: whether to attempt the `_favicon/` URL. There
is no feature test for "this browser serves cached favicons" (the URL simply
404s) and probing it per tile would be worse than one capability check.

## Known rough edges

- **Firefox temporary add-ons** are removed on restart. A permanent install
  needs a Mozilla-signed package (`web-ext sign`).
- **Firefox new-tab focus:** Firefox keeps the keyboard in the address bar when
  a new tab opens, so `⌘K` is not needed there: click the field or press `/`
  after focusing the page.
- **Opera's Start page** must be released to extensions in settings, as above.
- **Incognito / private windows:** the new tab is overridden only if you allow
  the extension to run there, in the browser's extension settings.
- **Chromium 114 is the floor** because `side_panel` was added in 114. The rest
  of GlassOS runs on considerably older versions, so lowering that floor is a
  matter of making the side panel conditional if it ever matters.

## Testing a build

```bash
npm run build
```

Then load each package as described in the README. The **About** pane in
Settings reports what the running browser actually supports (runtime, side
panel, cached favicons and `backdrop-filter`) which is the quickest way to
confirm a build behaves as this table claims.
