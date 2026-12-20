# Permissions

GlassOS asks for as little as it can, as late as it can, and explains each
request where it is made rather than burying it in a manifest.

## Granted at install

### `storage`, required

Holds your settings, notes, reminders and reading list in the browser's
extension storage, on this device. Uploaded wallpapers go to IndexedDB instead,
because they are too large for the storage quota.

Nothing here is synced to a server. There is no GlassOS account and no GlassOS
backend.

## Requested only when you ask

Each of these is an *optional* permission. The browser shows its own consent
prompt, triggered by a button you press, and you can revoke any of them in
**Settings → Privacy** or in the browser's own extension settings.

| Permission | Asked for by | What GlassOS does with it |
| --- | --- | --- |
| `topSites` | The Frequently Visited widget, the side panel's Top tab | Reads the list the browser already keeps. Rendered locally, never transmitted |
| `bookmarks` | The Bookmarks widget, the side panel's Bookmarks tab | Reads titles and URLs. **Read-only.** GlassOS never creates, edits or deletes a bookmark |
| `history` | The side panel's History tab, and search-field completion | Searches the last 90 days for matches to what you typed. The query never leaves the browser |
| `favicon` | Settings → Privacy → Site icons | Lets Chromium serve icons from the cache it already holds, so tiles show real site icons. Firefox has no equivalent API, so GlassOS draws a tinted monogram there instead |

If you decline, the feature degrades rather than breaking: the widget shows its
explanation and an **Allow** button, and everything else carries on.

## Network

Three kinds of outbound request exist, all visible in Settings → Privacy, and
each one switchable off there.

### Weather, via Open-Meteo

Active only once you choose a city in the Weather widget.

- GlassOS **never requests the geolocation permission.** The first city it
  suggests comes from the time zone your browser already reports, which involves
  no network call and no coordinates.
- Only the chosen city's coordinates, rounded to two decimal places (roughly a
  kilometre) are sent. That is plenty for a forecast and well short of
  pinpointing anyone.
- Responses are cached for fifteen minutes.
- No account, no API key, no identifier of any kind is sent.
- Hosts: `api.open-meteo.com`, `geocoding-api.open-meteo.com`.

These hosts are declared as *optional* origins. Open-Meteo sends permissive CORS
headers, so the requests normally succeed with no host permission at all; the
declaration exists so GlassOS can offer to ask for access if a request is ever
blocked, instead of showing an error you cannot act on.

### Search suggestions, from your chosen engine

Off by default. When you turn it on, GlassOS asks for access to that one
engine's suggestion host, and from then on sends what you type to it as you type
it, exactly what the browser's own address bar does with suggestions enabled.

- Hosts: `suggestqueries.google.com`, `duckduckgo.com`, `api.bing.com`, one at
  a time, whichever engine you are using.
- Requests are sent with `credentials: 'omit'`, so no cookies go with them.
- Turn it off and the search field makes no requests at all. Nothing is sent
  anywhere until you press Return.

### Site icons, from each site

On by default, because a tile showing a letter does not look like the site it
points at.

For each site you have a tile for, GlassOS asks that site for its own icon,
trying `apple-touch-icon.png` first, since it is the sharp one, and falling back
to `favicon.svg` and `favicon.ico`.

- The request goes to **that site and nowhere else.** No third-party favicon
  service is involved at any point. Such a service would receive the full list
  of sites you have pinned, which is the thing actually worth avoiding.
- Each site is asked **once**, and the answer is remembered for 30 days, so
  opening a new tab makes no requests at all after the first time.
- The probe is an `<img>` load, not `fetch`, so it carries no custom headers and
  needs no host permission.
- Failures are remembered too, for 3 days, so a site without an icon is not
  re-asked on every new tab.
- Settings → Privacy shows how many sites are remembered and has a **Forget**
  button that empties the list.

Switch it off and tiles fall back to the browser's cached favicon where the
`favicon` permission allows, and to a tinted monogram otherwise. Both are
entirely local.

## What GlassOS does not do

- **No content scripts.** The manifest declares none, so GlassOS runs no code on
  any page you visit and cannot see, read or alter them.
- **No analytics, telemetry, crash reporting or usage counting.** None.
- **No third-party favicon service.** Those services receive a list of every
  site you have a tile for. GlassOS asks each site directly, uses the browser's
  own cache, or draws a monogram. It never routes icons through anyone else.
- **No remote code.** Everything executed is in the package you installed.
- **No `<all_urls>`, no `tabs` permission.** The side panel reads the current
  tab's title and URL through `tabs.query`, which needs no permission for the
  active tab in this context, and only to offer "save to reading list".

## Verifying this

The claims above are checkable in the built package:

```bash
cat dist/chrome/manifest.json          # the complete permission set
grep -r "content_scripts" dist/        # no matches
grep -ro "fetch(" dist/chrome/assets/  # every outbound call site
```

Everything the extension can reach is in that manifest. There is nothing else.
