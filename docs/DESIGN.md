# Design notes

How the Liquid Glass look is actually built, and why it is built that way.
Written for whoever has to change it next.

## The material

A pane of glass is not a blur. In macOS it is five physical effects stacked in
a fixed order, and GlassOS builds each one explicitly:

1. **Tint.** A thin wash of colour, so the pane has a body of its own.
2. **Refraction.** Light-bending gradients that make the pane feel like it has
   thickness rather than being a flat filter.
3. **Sheen.** A specular highlight near the top-left, where a window would catch
   the light.
4. **Rim.** A hairline along the edge, brighter at the top, almost gone at the
   bottom, which is what reads as a physical border.
5. **Cast shadow.** A soft, large, low-opacity shadow placing the pane above
   what it covers.

In CSS that becomes `background-color` plus layered `background-image`
gradients, `backdrop-filter: blur() saturate() brightness()`, inset box-shadows,
a `::before` carrying the specular radial, and an `::after` drawing the rim as a
masked gradient border with `mask-composite: exclude`.

All of it lives in `src/styles/glass.css`, and is reached only through
`src/ui/Glass.tsx`. No component writes `backdrop-filter` itself. That rule is
what keeps the surfaces coherent.

## Three levels, not one

The brief asked for reusable materials rather than one blur applied everywhere,
and the three levels map to depth, not to decoration:

| Level | Blur | Shadow | Used for |
| --- | --- | --- | --- |
| `primary` | 36px | level 4 | Search field, Control Centre, settings shell, side panel |
| `secondary` | 26px | level 3 | Widgets, popovers, menus, dialogs |
| `subtle` | 18px | level 1 | Icon buttons, tooltips, chips, small controls |

A primary surface is thicker and sits higher. A subtle surface is nearly
weightless and sits almost flush. Depth is consistent because it is the
material, not an opacity chosen per component.

### Dark glass is thinner than light glass

Not a typo. A dark tint at light-mode opacity reads as grey mud over a coloured
wallpaper, because it is subtracting the very colour the material should be
carrying. So dark mode keeps the tint thin and pushes `saturate()` to 190% and
`brightness()` to 1.16, which lets the backdrop's hue through and makes the pane
feel like glass over colour rather than a sheet of felt.

## Tuning layer

Every knob in the UI, glass intensity, blur, motion, corner radius, accent hue,
is a CSS custom property written as an inline style on `<html>` by
`src/store/settings.tsx`:

```
--gos-glass   0 .. 1.4   multiplies every tint alpha and rim opacity
--gos-blur    0 .. 1.4   multiplies every blur radius
--gos-motion  0 .. 1.4   multiplies every duration (0.001 when off)
--gos-radius-scale        multiplies every radius token
```

Component CSS only ever reads derived tokens. So a slider moving from 1 to 0.6
rebalances every surface in all four pages at once, with no component knowing it
happened, and a feature added later inherits the settings for free.

One consequence worth knowing: because these are inline styles, no stylesheet
rule can override them. `@media (prefers-reduced-motion)` loses to an inline
`--gos-motion`. The preference is therefore resolved in JS and folded into the
value written, which is also why `MotionConfig reducedMotion` is set from the
same resolved value.

## The gradient trap

Never end a gradient stop at the `transparent` keyword. `transparent` is
`rgba(0, 0, 0, 0)`, so the browser interpolates toward *black* on its way to
zero alpha and leaves a grey halo. Every lobe in `src/lib/wallpapers.ts` fades to
`rgba(r, g, b, 0)` of its own colour instead. The first draft of the wallpapers
looked washed out for exactly this reason.

## Wallpapers

Thirty-one originals, twenty-three gradients and eight solids, written as data
rather than drawn: a `Recipe` is a base
ramp, a set of radial `Lobe`s and an optional `Sweep`, the long soft arc of light
that gives the macOS Sonoma and Sequoia wallpapers their signature. `toCss()`
composites sweep over lobes over ramp.

Nothing is hotlinked and no copyrighted image ships. Uploaded images go to
IndexedDB, never to a server.

They are grouped by what they are for rather than by hue: **Aurora** for deep
saturated night skies, **Horizon** for landscape light, **Bloom** for pale
pastels that keep dark text legible, **Graphite** for near-monochrome work
backdrops, and **Solid** for flat fills.

Each recipe also declares a `tone` and an `accent`:

- **`tone`** drives `data-wallpaper-tone`, which is separate from the UI theme
  because a user can legitimately run light chrome over a dark photo. Text drawn
  directly on the wallpaper (`.on-media`) flips its colour and shadow off the
  tone, not the theme. Before that existed, light mode drew a white clock on a
  pale wallpaper.
- **`accent`** is what "tint UI to wallpaper" reads, so controls pick up the
  wallpaper's hue.

## Typography

SF Pro Display and SF Pro Text first, because on macOS they are already there
and using the system font is the point. Inter next for anyone who has it.
Then the platform UI stack. Nothing is downloaded, so there is no font flash
and no third-party request.

Four roles only (`--font-ui`, `--font-display`, `--font-rounded`,
`--font-mono`), and tracking tightens as size grows (`-0.022em` at display
size, loosening to positive tracking at caption size), which is how Apple's
optical sizing behaves and why text at 11px and at 92px both look settled.

The clock runs at weight 250. Anything heavier stops looking like a system clock
and starts looking like a web page's hero.

## Motion

Five springs in `src/lib/motion.ts`, chosen by what is moving:

| Spring | Stiffness / damping | For |
| --- | --- | --- |
| `springPanel` | 420 / 38 | Large surfaces opening |
| `springPopover` | 520 / 36 | Menus, popovers |
| `springControl` | 700 / 34 | Segmented thumbs, switches |
| `springPress` | 900 / 40 | Press compression |
| `easeFade` | (tween) | Pure opacity |

Rules held throughout: nothing bounces past its target more than once; nothing
animates a property that costs layout; nothing delays a function behind its own
animation; and reduced motion collapses durations rather than disabling
behaviour, so the interface stays usable rather than becoming static and broken.

The dock magnification is driven by motion values and `useTransform`, not React
state, so dragging the pointer across it costs no re-renders.

## Site icons

A tile that shows a letter reads as a placeholder, so GlassOS asks each site for
its own icon and prefers `apple-touch-icon.png`, which is 180px and therefore
still crisp on a retina display. A result of 64px or more is treated as a
full-bleed app icon and fills the tile; anything smaller is a glyph and sits
centred at 62%, because stretching a 16px favicon turns it to mush.

The silhouette is a **superellipse mask**, not a `border-radius`. A radius is a
quarter circle and meets the straight edge with a visible break in curvature;
the mask in `controls.css` is the continuous curve Apple uses, and at tile size
that difference is most of why their icons look settled rather than merely
rounded. A masked element cannot cast an outer `box-shadow`, so the rim is drawn
inside as a ring and the drop shadow is a `filter`, which also means the shadow
follows the squircle rather than a rectangle.

The monogram is rendered underneath the image rather than instead of it, so a
tile is never briefly blank: the letter simply fades out as the icon fades in.

## Interface icons

Lucide only, at a consistent stroke. No emoji in the interface, anywhere. No
Apple marks, logos or San Francisco glyphs are shipped. The weather glyphs are
drawn as SVG in `WeatherGlyph.tsx` rather than taken from anywhere.

## Layout

A single column that holds its measure: hero, search, shortcuts, widget rail,
dock. The rail reflows from three columns to two to one, widgets can be
full-width, and the whole page is tested at 900px as well as at 1440 and 2560.
High-DPI needs no special handling because everything is CSS and SVG.

## Where to change what

| Want to change | Edit |
| --- | --- |
| A colour, radius, duration, font | `src/styles/tokens.css` |
| How glass is physically built | `src/styles/glass.css` |
| What a setting does | `src/store/settings.tsx` |
| A wallpaper | `src/lib/wallpapers.ts` |
| A spring | `src/lib/motion.ts` |
| A control's look | `src/ui/controls.css` |
| Browser capability handling | `src/lib/browser.ts` |

Adding a surface means composing `<Glass level=...>` and using existing tokens.
If a new component needs a new token, the token belongs in `tokens.css`, not in
the component.
