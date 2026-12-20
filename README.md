<div align="center">

# GlassOS

**A macOS-inspired Liquid Glass environment for Chromium browsers and Firefox.**

New tab · Search · Widgets · Control Centre · Side panel · Settings

</div>

<img src="docs/screenshots/newtab-dark.jpg" alt="The GlassOS new tab: a large clock, a floating search field, shortcut tiles, a dock, and a rail of translucent widgets over a blue gradient wallpaper." width="100%">

---

## What this is

GlassOS restyles the parts of a browser an extension is allowed to own (the
new tab, the toolbar popup, the side panel and its own settings window) into a
coherent, Apple-inspired interface built on a real translucent-material system.

It is a working product, not a mock-up. Every control does something, every
setting takes effect immediately, and nothing is stubbed.

**What it is not:** an extension cannot restyle the browser's window frame, tab
strip, address bar or native menus. GlassOS does not pretend otherwise. See
[Limitations](#limitations).

## Features

**New tab.** Clock and date with a greeting, a floating search field with its
own engine picker, a drag-to-rearrange shortcut grid, a magnifying dock, and a
rail of widgets.

**Search.** Eight engines, keyboard-first (`⌘K` / `Ctrl-K` or `/` to focus,
arrows to move, Return to go). It recognises bare hostnames and opens them
instead of searching. Optional live suggestions and history completion. It does
not touch, and does not try to replace, the browser's own address bar.

**Widgets.** Weather, Calendar, World Clock, Notes, Reminders, Frequently
Visited, Bookmarks and Quick Links. Each can be shown, hidden, resized between
half and full width, and reordered by dragging.

**Control Centre.** `⌥Space`, the menu-bar button or the dock. Appearance,
glass intensity, background blur, motion, dock, wallpaper and widget visibility,
all live.

**Settings.** A full System-Settings-style window: appearance, accent, material,
motion, typography, thirty-one wallpapers (or your own images), widgets, search,
shortcuts, clock and date, privacy, and a reset.

**Side panel.** Bookmarks, a reading list that can save the current tab, notes
shared with the Notes widget, history search and top sites.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/control-centre.jpg" alt="The Control Centre open over the new tab, showing appearance buttons, glass and blur sliders, wallpaper swatches and widget chips."></td>
<td width="50%"><img src="docs/screenshots/newtab-light.jpg" alt="The same new tab in light appearance over a pale blue wallpaper."></td>
</tr>
<tr>
<td><img src="docs/screenshots/settings-appearance.jpg" alt="The settings window, Appearance pane, with a sidebar of sections and grouped rows of controls."></td>
<td><img src="docs/screenshots/settings-wallpaper.jpg" alt="The settings window, Wallpaper pane, showing a grid of gradient wallpaper previews."></td>
</tr>
<tr>
<td><img src="docs/screenshots/popup.jpg" alt="The toolbar popup, a compact Control Centre." width="340"></td>
<td><img src="docs/screenshots/sidepanel.jpg" alt="The side panel showing the Notes tab." width="340"></td>
</tr>
</table>

## Download

Ready-to-load builds, no clone and no Node needed:

| Browser | Download |
| --- | --- |
| Chrome, Brave, Opera, Edge, Vivaldi, Arc | [glassos-chrome.zip](https://github.com/RAJA-RAFAY/claudecode/raw/main/release/glassos-chrome.zip) |
| Firefox | [glassos-firefox.zip](https://github.com/RAJA-RAFAY/claudecode/raw/main/release/glassos-firefox.zip) |

Unzip, then follow [Install](#install) below. Keep the unzipped folder somewhere
permanent: an unpacked extension runs from the folder you point the browser at,
so moving or deleting it disables the extension.

## Install

### From a download

Skip to [Load it, Chromium](#load-it-chromium-chrome-brave-opera-edge) or
[Load it, Firefox](#load-it-firefox). The downloads above are already built.

### From source

```bash
npm install
npm run build
```

That writes two self-contained packages:

| Path | For |
| --- | --- |
| `dist/chrome` | Chrome, Brave, Opera, Edge, Vivaldi, Arc |
| `dist/firefox` | Firefox |

### Load it, Chromium (Chrome, Brave, Opera, Edge)

1. Open `chrome://extensions` (in Brave `brave://extensions`, in Opera `opera://extensions`, in Edge `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist/chrome` folder.
4. Open a new tab.

Opera additionally needs *Settings → Advanced → Browser → "Allow extensions to
replace the Start page"* before it will hand over the new tab.

### Load it, Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Choose `dist/firefox/manifest.json`.
4. Open a new tab.

A temporary add-on is removed when Firefox restarts. For a permanent install the
package has to be signed by Mozilla (`web-ext sign`), which needs an AMO account.

### Development

```bash
npm run dev        # Vite dev server; pages run as ordinary web pages
npm run typecheck  # strict TypeScript, no emit
npm run build      # both targets
npm run zip        # store-ready archives
```

In `npm run dev` there is no extension runtime, so settings fall back to
`localStorage` and anything needing a permission reports itself unavailable.
Everything visual and every setting still works.

## Permissions

GlassOS is installed with **one** permission: `storage`. Everything that reads
your data is optional, requested from a button you press, and revocable in
Settings → Privacy.

| Permission | Required? | What it is for |
| --- | --- | --- |
| `storage` | Yes | Settings, notes, reminders, reading list, on your device |
| `topSites` | Optional | The Frequently Visited widget and side-panel tab |
| `bookmarks` | Optional | Bookmarks widget and side-panel tab. Read-only |
| `history` | Optional | History search, and search-field completion |
| `favicon` | Optional, Chromium only | Real site icons from the browser's own cache |
| Weather hosts | Optional | Open-Meteo, only once you pick a city |
| Suggestion host | Optional | Your chosen engine's suggestion feed, only if you turn it on |
| Site icons | On, switchable off | Each site is asked once for its own icon. No third-party icon service |

There is no content script, so GlassOS runs no code on any page you visit. There
is no analytics, no telemetry and no server of its own. The only requests it can
make are the three in that table, each goes to the site or service it names and
to no one else, and each is yours to switch off. Full detail in
[docs/PERMISSIONS.md](docs/PERMISSIONS.md).

## Limitations

A browser extension can restyle its own pages and nothing else. GlassOS owns the
new tab, the popup, the side panel and its settings window. It **cannot** restyle:

- the window frame, title bar or traffic lights;
- the tab strip;
- the address bar / omnibox;
- the browser's native menus and dialogs;
- the new tab in a private or incognito window, unless you allow it there.

The traffic lights GlassOS draws appear only on surfaces it genuinely owns, and
they are real controls there, not decoration implying it is driving the window.

Making the whole browser window look like macOS needs a desktop application
wrapping a browser engine, not an extension. The codebase is laid out so that
remains possible: the design system, state layer and feature components contain
no extension APIs at all, and everything that touches them goes through a single
adapter in `src/lib/browser.ts`.

## Architecture

```
src/
  styles/      tokens, Liquid Glass materials, typographic base
  ui/          the control kit: Glass, Switch, Slider, Segmented, Popover, …
  lib/         browser adapter, storage, wallpapers, weather, motion, hooks
  store/       settings and user collections
  features/    hero · search · shortcuts · dock · widgets · control-centre
               · menubar · settings
  newtab/ popup/ sidepanel/ options/   the four extension pages
  background/  the service worker
manifest/base.json   one manifest, specialised per target by scripts/finalize.mjs
```

The three glass levels, the motion springs and every token are documented in
[docs/DESIGN.md](docs/DESIGN.md). Browser differences are in
[docs/BROWSER-SUPPORT.md](docs/BROWSER-SUPPORT.md).

## Licence and attribution

Original work. Icons are [Lucide](https://lucide.dev) (ISC). Weather data is
[Open-Meteo](https://open-meteo.com). Wallpapers are CSS gradients written in
this repository. No third-party image assets are bundled or hot-linked.
Typefaces come from your system; none are downloaded.

GlassOS is an independent project inspired by macOS. It is not affiliated with,
endorsed by, or connected to Apple Inc., and ships none of Apple's trademarks,
logos or artwork.
