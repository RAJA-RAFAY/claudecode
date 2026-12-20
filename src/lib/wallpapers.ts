/* =============================================================================
   Wallpapers
   ---------------------------------------------------------------------------
   Every preset is drawn with CSS gradients: original artwork, no bundled
   photographs and nothing hot-linked, so there is no third-party licence
   anywhere in the package and the whole set costs zero bytes of image data.

   A preset is a declarative recipe rather than a CSS string: a base ramp, a
   few soft colour lobes, and an optional light sweep. `toCss` composites them
   in the order the eye reads them: sweep on top, lobes beneath, ramp behind.
   ========================================================================== */

export interface Wallpaper {
  id: string;
  name: string;
  group: 'Aurora' | 'Horizon' | 'Bloom' | 'Graphite' | 'Solid';
  /** Which UI tone the backdrop asks for, read by "match the wallpaper". */
  tone: 'light' | 'dark';
  accent: number;
  /** A complete CSS `background` shorthand value. */
  css: string;
}

type RGB = [number, number, number];

interface Lobe {
  colour: RGB;
  alpha: number;
  x: string;
  y: string;
  size: string;
}

interface Sweep {
  alpha: number;
  x: string;
  y: string;
  size: string;
}

interface Recipe {
  ramp: string;
  lobes: Lobe[];
  sweep?: Sweep;
}

/**
 * One soft colour lobe.
 *
 * Each stop fades to its *own* colour at zero alpha rather than to the
 * `transparent` keyword. That matters: `transparent` is rgba(0,0,0,0), so a
 * browser interpolating towards it drags the ramp through black and leaves a
 * grey halo round the lobe. Fading to rgba(r,g,b,0) keeps the gradient clean.
 */
const lobeCss = ({ colour: [r, g, b], alpha, x, y, size }: Lobe): string =>
  `radial-gradient(${size} at ${x} ${y},` +
  ` rgba(${r},${g},${b},${alpha}) 0%,` +
  ` rgba(${r},${g},${b},${+(alpha * 0.45).toFixed(3)}) 38%,` +
  ` rgba(${r},${g},${b},0) 72%)`;

/**
 * The signature macOS light sweep: a broad, very soft arc of light crossing
 * the frame. It is what stops a gradient wallpaper reading as a flat fill,
 * and it gives the glass above it something with structure to refract.
 */
const sweepCss = ({ alpha, x, y, size }: Sweep): string =>
  `radial-gradient(${size} at ${x} ${y},` +
  ` rgba(255,255,255,${alpha}) 0%,` +
  ` rgba(255,255,255,${+(alpha * 0.5).toFixed(3)}) 24%,` +
  ` rgba(255,255,255,${+(alpha * 0.14).toFixed(3)}) 50%,` +
  ` rgba(255,255,255,0) 76%)`;

const toCss = ({ ramp, lobes, sweep }: Recipe): string =>
  [...(sweep ? [sweepCss(sweep)] : []), ...lobes.map(lobeCss), ramp].join(', ');

const WHITE: RGB = [255, 255, 255];

interface Preset extends Omit<Wallpaper, 'css'> {
  recipe?: Recipe;
  solid?: string;
}

const PRESETS: Preset[] = [
  {
    id: 'tahoe-dawn',
    name: 'Tahoe Dawn',
    group: 'Aurora',
    tone: 'dark',
    accent: 214,
    recipe: {
      ramp: 'linear-gradient(155deg, #04123a 0%, #0f3182 32%, #2f72d8 62%, #8ac2f7 100%)',
      sweep: { alpha: 0.5, x: '92%', y: '-8%', size: '125% 88%' },
      lobes: [
        { colour: [120, 190, 255], alpha: 0.5, x: '14%', y: '78%', size: '92% 74%' },
        { colour: [8, 24, 80], alpha: 0.72, x: '4%', y: '6%', size: '64% 54%' },
        { colour: WHITE, alpha: 0.26, x: '62%', y: '42%', size: '58% 48%' },
      ],
    },
  },
  {
    id: 'sequoia-tide',
    name: 'Sequoia Tide',
    group: 'Aurora',
    tone: 'dark',
    accent: 232,
    recipe: {
      ramp: 'linear-gradient(160deg, #141872 0%, #3a3eb4 30%, #7159e2 60%, #c295f5 100%)',
      sweep: { alpha: 0.44, x: '84%', y: '-10%', size: '122% 92%' },
      lobes: [
        { colour: [132, 126, 255], alpha: 0.55, x: '8%', y: '74%', size: '88% 70%' },
        { colour: [255, 168, 220], alpha: 0.34, x: '94%', y: '92%', size: '64% 58%' },
        { colour: [16, 16, 78], alpha: 0.5, x: '2%', y: '4%', size: '58% 48%' },
      ],
    },
  },
  {
    id: 'aurora-mint',
    name: 'Aurora Mint',
    group: 'Aurora',
    tone: 'dark',
    accent: 168,
    recipe: {
      ramp: 'linear-gradient(150deg, #01242e 0%, #06606a 32%, #169c88 62%, #94ebc2 100%)',
      sweep: { alpha: 0.42, x: '94%', y: '-6%', size: '118% 86%' },
      lobes: [
        { colour: [86, 232, 206], alpha: 0.48, x: '16%', y: '84%', size: '88% 70%' },
        { colour: [3, 26, 54], alpha: 0.62, x: '2%', y: '2%', size: '60% 50%' },
      ],
    },
  },
  {
    id: 'sierra-dusk',
    name: 'Sierra Dusk',
    group: 'Horizon',
    tone: 'dark',
    accent: 300,
    recipe: {
      ramp:
        'linear-gradient(165deg, #200835 0%, #5f1059 28%, #b02d66 56%, #fa7d4c 85%, #ffd08c 100%)',
      sweep: { alpha: 0.3, x: '86%', y: '106%', size: '122% 80%' },
      lobes: [
        { colour: [134, 42, 178], alpha: 0.5, x: '10%', y: '14%', size: '80% 64%' },
        { colour: [255, 210, 150], alpha: 0.4, x: '92%', y: '94%', size: '70% 54%' },
      ],
    },
  },
  {
    id: 'monterey-sun',
    name: 'Monterey Sun',
    group: 'Horizon',
    tone: 'light',
    accent: 28,
    recipe: {
      ramp: 'linear-gradient(160deg, #ffe2b0 0%, #ffab6b 30%, #f4785d 60%, #d9486e 100%)',
      sweep: { alpha: 0.6, x: '22%', y: '-10%', size: '120% 86%' },
      lobes: [
        { colour: [255, 112, 86], alpha: 0.42, x: '90%', y: '86%', size: '74% 62%' },
      ],
    },
  },
  {
    id: 'ventura-sky',
    name: 'Ventura Sky',
    group: 'Horizon',
    tone: 'light',
    accent: 205,
    recipe: {
      ramp: 'linear-gradient(170deg, #eaf6ff 0%, #abd6fa 30%, #6cb2f2 62%, #8ca8ea 100%)',
      sweep: { alpha: 0.75, x: '20%', y: '-12%', size: '122% 90%' },
      lobes: [
        { colour: [132, 198, 255], alpha: 0.5, x: '88%', y: '82%', size: '74% 62%' },
      ],
    },
  },
  {
    id: 'linen',
    name: 'Linen',
    group: 'Horizon',
    tone: 'light',
    accent: 26,
    recipe: {
      ramp: 'linear-gradient(165deg, #fdf8f2 0%, #f3e7d9 38%, #e5d3c2 70%, #cdb6a3 100%)',
      sweep: { alpha: 0.8, x: '28%', y: '-6%', size: '110% 80%' },
      lobes: [
        { colour: [198, 166, 144], alpha: 0.42, x: '90%', y: '90%', size: '64% 54%' },
      ],
    },
  },
  {
    id: 'graphite',
    name: 'Graphite',
    group: 'Graphite',
    tone: 'dark',
    accent: 220,
    recipe: {
      ramp: 'linear-gradient(160deg, #0a0c11 0%, #161922 42%, #222630 72%, #363c49 100%)',
      sweep: { alpha: 0.14, x: '82%', y: '-4%', size: '110% 80%' },
      lobes: [
        { colour: [124, 156, 216], alpha: 0.24, x: '78%', y: '14%', size: '74% 58%' },
        { colour: [82, 94, 136], alpha: 0.22, x: '10%', y: '86%', size: '74% 62%' },
      ],
    },
  },
  {
    id: 'midnight-amber',
    name: 'Midnight Amber',
    group: 'Graphite',
    tone: 'dark',
    accent: 38,
    recipe: {
      ramp: 'linear-gradient(158deg, #0d0d16 0%, #1b1726 40%, #302334 70%, #4e3530 100%)',
      sweep: { alpha: 0.1, x: '18%', y: '-4%', size: '100% 74%' },
      lobes: [
        { colour: [255, 186, 90], alpha: 0.34, x: '84%', y: '82%', size: '74% 62%' },
        { colour: [96, 74, 212], alpha: 0.24, x: '12%', y: '12%', size: '74% 58%' },
      ],
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    group: 'Graphite',
    tone: 'dark',
    accent: 260,
    recipe: {
      ramp: 'linear-gradient(170deg, #04050a 0%, #0c0e15 58%, #16181f 100%)',
      lobes: [
        { colour: [118, 96, 230], alpha: 0.3, x: '72%', y: '16%', size: '80% 62%' },
        { colour: [42, 124, 206], alpha: 0.18, x: '18%', y: '90%', size: '74% 58%' },
      ],
    },
  },
  {
    id: 'northern-light',
    name: 'Northern Light',
    group: 'Aurora',
    tone: 'dark',
    accent: 156,
    recipe: {
      ramp: 'linear-gradient(168deg, #03091c 0%, #072a44 32%, #0c4a5e 62%, #14717a 100%)',
      sweep: { alpha: 0.24, x: '66%', y: '-16%', size: '132% 94%' },
      lobes: [
        // Two ribbons rather than one. A single band reads as a smudge at
        // thumbnail size; crossing a bright green one with a cooler, lower
        // one is what makes it legible as an aurora.
        { colour: [88, 255, 190], alpha: 0.6, x: '30%', y: '24%', size: '104% 38%' },
        { colour: [96, 226, 255], alpha: 0.4, x: '72%', y: '44%', size: '88% 32%' },
        { colour: [148, 130, 255], alpha: 0.3, x: '88%', y: '66%', size: '72% 46%' },
        { colour: [2, 6, 18], alpha: 0.72, x: '50%', y: '112%', size: '124% 58%' },
      ],
    },
  },
  {
    id: 'nebula',
    name: 'Nebula',
    group: 'Aurora',
    tone: 'dark',
    accent: 282,
    recipe: {
      ramp: 'linear-gradient(152deg, #0a0420 0%, #2a0d4e 34%, #5c1a74 64%, #a8387f 100%)',
      sweep: { alpha: 0.26, x: '80%', y: '-8%', size: '124% 88%' },
      lobes: [
        { colour: [196, 96, 255], alpha: 0.44, x: '22%', y: '72%', size: '88% 70%' },
        { colour: [255, 128, 170], alpha: 0.3, x: '88%', y: '88%', size: '66% 56%' },
        { colour: [6, 2, 20], alpha: 0.66, x: '4%', y: '4%', size: '62% 52%' },
      ],
    },
  },
  {
    id: 'glacier',
    name: 'Glacier',
    group: 'Aurora',
    tone: 'light',
    accent: 190,
    recipe: {
      ramp: 'linear-gradient(166deg, #f2fbff 0%, #c3eaf6 32%, #86cfe6 64%, #4ea7cc 100%)',
      sweep: { alpha: 0.82, x: '26%', y: '-12%', size: '120% 88%' },
      lobes: [
        { colour: [120, 206, 230], alpha: 0.46, x: '88%', y: '84%', size: '76% 62%' },
        { colour: [255, 255, 255], alpha: 0.5, x: '48%', y: '36%', size: '64% 48%' },
      ],
    },
  },
  {
    id: 'desert-dusk',
    name: 'Desert Dusk',
    group: 'Horizon',
    tone: 'dark',
    accent: 20,
    recipe: {
      ramp: 'linear-gradient(164deg, #1b0c22 0%, #4a1630 26%, #933a3c 56%, #d97a42 82%, #f6c178 100%)',
      sweep: { alpha: 0.26, x: '78%', y: '104%', size: '124% 78%' },
      lobes: [
        { colour: [86, 26, 70], alpha: 0.48, x: '8%', y: '10%', size: '82% 62%' },
        { colour: [255, 198, 128], alpha: 0.36, x: '86%', y: '96%', size: '72% 52%' },
      ],
    },
  },
  {
    id: 'coastal-fog',
    name: 'Coastal Fog',
    group: 'Horizon',
    tone: 'light',
    accent: 198,
    recipe: {
      ramp: 'linear-gradient(172deg, #f7fafb 0%, #dde8ed 34%, #c0d2db 66%, #9fb4c2 100%)',
      sweep: { alpha: 0.86, x: '32%', y: '-8%', size: '116% 84%' },
      lobes: [
        { colour: [168, 196, 212], alpha: 0.4, x: '86%', y: '88%', size: '70% 58%' },
        { colour: [255, 248, 236], alpha: 0.44, x: '20%', y: '52%', size: '70% 54%' },
      ],
    },
  },
  {
    id: 'blossom',
    name: 'Blossom',
    group: 'Horizon',
    tone: 'light',
    accent: 338,
    recipe: {
      ramp: 'linear-gradient(162deg, #fff4f7 0%, #fcd9e6 34%, #f3b4cf 66%, #d98fb8 100%)',
      sweep: { alpha: 0.8, x: '24%', y: '-10%', size: '118% 86%' },
      lobes: [
        { colour: [255, 190, 170], alpha: 0.42, x: '90%', y: '18%', size: '68% 56%' },
        { colour: [196, 142, 220], alpha: 0.3, x: '12%', y: '94%', size: '72% 56%' },
      ],
    },
  },
  {
    id: 'steel',
    name: 'Steel',
    group: 'Graphite',
    tone: 'dark',
    accent: 206,
    recipe: {
      ramp: 'linear-gradient(162deg, #080b10 0%, #121923 44%, #1d2733 72%, #2b3845 100%)',
      sweep: { alpha: 0.16, x: '76%', y: '-6%', size: '112% 80%' },
      lobes: [
        { colour: [96, 162, 214], alpha: 0.26, x: '84%', y: '22%', size: '72% 56%' },
        { colour: [40, 58, 80], alpha: 0.34, x: '8%', y: '88%', size: '76% 62%' },
      ],
    },
  },
  {
    id: 'moss',
    name: 'Moss',
    group: 'Graphite',
    tone: 'dark',
    accent: 142,
    recipe: {
      ramp: 'linear-gradient(158deg, #060d0a 0%, #0f1d16 42%, #1a2d22 72%, #2a4332 100%)',
      sweep: { alpha: 0.12, x: '80%', y: '-4%', size: '108% 78%' },
      lobes: [
        { colour: [110, 196, 142], alpha: 0.26, x: '78%', y: '18%', size: '74% 58%' },
        { colour: [196, 170, 96], alpha: 0.16, x: '14%', y: '90%', size: '70% 56%' },
      ],
    },
  },
  {
    id: 'oxide',
    name: 'Oxide',
    group: 'Graphite',
    tone: 'dark',
    accent: 14,
    recipe: {
      ramp: 'linear-gradient(166deg, #0b0807 0%, #1a1110 44%, #2c1a16 74%, #43251c 100%)',
      sweep: { alpha: 0.1, x: '22%', y: '-4%', size: '104% 76%' },
      lobes: [
        { colour: [222, 110, 64], alpha: 0.28, x: '82%', y: '84%', size: '74% 60%' },
        { colour: [70, 58, 120], alpha: 0.2, x: '14%', y: '14%', size: '72% 56%' },
      ],
    },
  },
  {
    id: 'peony',
    name: 'Peony',
    group: 'Bloom',
    tone: 'light',
    accent: 318,
    recipe: {
      ramp: 'linear-gradient(158deg, #fff6fb 0%, #f7dced 32%, #e9bcdf 64%, #c79ad8 100%)',
      sweep: { alpha: 0.78, x: '26%', y: '-10%', size: '118% 86%' },
      lobes: [
        { colour: [255, 206, 196], alpha: 0.44, x: '88%', y: '20%', size: '70% 58%' },
        { colour: [150, 160, 240], alpha: 0.28, x: '10%', y: '92%', size: '74% 58%' },
      ],
    },
  },
  {
    id: 'sorbet',
    name: 'Sorbet',
    group: 'Bloom',
    tone: 'light',
    accent: 44,
    recipe: {
      ramp: 'linear-gradient(160deg, #fffaf0 0%, #ffe6c4 32%, #ffc9b0 64%, #f3a2ab 100%)',
      sweep: { alpha: 0.8, x: '22%', y: '-8%', size: '116% 84%' },
      lobes: [
        { colour: [168, 216, 222], alpha: 0.34, x: '90%', y: '86%', size: '70% 58%' },
        { colour: [255, 214, 150], alpha: 0.4, x: '18%', y: '46%', size: '66% 52%' },
      ],
    },
  },
  {
    id: 'seafoam',
    name: 'Seafoam',
    group: 'Bloom',
    tone: 'light',
    accent: 168,
    recipe: {
      ramp: 'linear-gradient(168deg, #f4fffb 0%, #d2f3e7 34%, #a9e1d4 66%, #7cc0bd 100%)',
      sweep: { alpha: 0.82, x: '28%', y: '-10%', size: '116% 84%' },
      lobes: [
        { colour: [148, 214, 236], alpha: 0.38, x: '88%', y: '84%', size: '72% 58%' },
        { colour: [255, 250, 220], alpha: 0.4, x: '22%', y: '26%', size: '66% 52%' },
      ],
    },
  },
  {
    id: 'lavender-haze',
    name: 'Lavender Haze',
    group: 'Bloom',
    tone: 'light',
    accent: 262,
    recipe: {
      ramp: 'linear-gradient(164deg, #f8f6ff 0%, #e2dcfb 34%, #c9c0f2 66%, #a79fe0 100%)',
      sweep: { alpha: 0.8, x: '24%', y: '-10%', size: '118% 86%' },
      lobes: [
        { colour: [196, 214, 255], alpha: 0.42, x: '86%', y: '24%', size: '70% 56%' },
        { colour: [240, 190, 224], alpha: 0.32, x: '14%', y: '92%', size: '72% 58%' },
      ],
    },
  },
  { id: 'solid-ink', name: 'Ink', group: 'Solid', tone: 'dark', accent: 220, solid: '#0b0d13' },
  { id: 'solid-slate', name: 'Slate', group: 'Solid', tone: 'dark', accent: 215, solid: '#1d2129' },
  { id: 'solid-paper', name: 'Paper', group: 'Solid', tone: 'light', accent: 212, solid: '#eef0f4' },
  { id: 'solid-bone', name: 'Bone', group: 'Solid', tone: 'light', accent: 30, solid: '#f6f1e9' },
  { id: 'solid-espresso', name: 'Espresso', group: 'Solid', tone: 'dark', accent: 24, solid: '#17110e' },
  { id: 'solid-pine', name: 'Pine', group: 'Solid', tone: 'dark', accent: 150, solid: '#0f1a16' },
  { id: 'solid-sage', name: 'Sage', group: 'Solid', tone: 'light', accent: 140, solid: '#eaf0e9' },
  { id: 'solid-mist', name: 'Mist', group: 'Solid', tone: 'light', accent: 200, solid: '#e9eef3' },
];

export const WALLPAPERS: Wallpaper[] = PRESETS.map(({ recipe, solid, ...rest }) => ({
  ...rest,
  css: recipe ? toCss(recipe) : (solid as string),
}));

export const DEFAULT_WALLPAPER = 'tahoe-dawn';

export const wallpaperById = (id: string): Wallpaper =>
  WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];

export const WALLPAPER_GROUPS = ['Aurora', 'Horizon', 'Bloom', 'Graphite', 'Solid'] as const;
