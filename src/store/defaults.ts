import type { Settings } from '@/lib/types';
import { DEFAULT_WALLPAPER } from '@/lib/wallpapers';

export const SETTINGS_VERSION = 1;
export const SETTINGS_KEY = 'settings';

export const DEFAULT_SHORTCUTS = [
  { id: 's1', title: 'Gmail', url: 'https://mail.google.com' },
  { id: 's2', title: 'Calendar', url: 'https://calendar.google.com' },
  { id: 's3', title: 'GitHub', url: 'https://github.com' },
  { id: 's4', title: 'YouTube', url: 'https://youtube.com' },
  { id: 's5', title: 'Maps', url: 'https://maps.google.com' },
  { id: 's6', title: 'Drive', url: 'https://drive.google.com' },
];

export const defaultSettings = (): Settings => ({
  version: SETTINGS_VERSION,
  theme: 'auto',
  tintUiToWallpaper: true,
  motion: 'full',
  glassIntensity: 1,
  blurIntensity: 1,
  cornerScale: 1,
  font: 'system',
  accentHue: 211,

  wallpaper: { kind: 'preset', id: DEFAULT_WALLPAPER },
  wallpaperDim: 0.06,
  wallpaperBlur: 0,

  greeting: true,
  greetingName: '',
  clock: { visible: true, format: '12h', seconds: false, dateStyle: 'full' },

  search: { engineId: 'google', suggestions: true, historyInline: true },
  dock: { visible: true, magnify: true },

  widgets: [
    { id: 'weather', visible: true, span: 2 },
    { id: 'calendar', visible: true, span: 1 },
    { id: 'worldClock', visible: true, span: 1 },
    { id: 'topSites', visible: true, span: 2 },
    { id: 'notes', visible: false, span: 1 },
    { id: 'reminders', visible: false, span: 1 },
    { id: 'bookmarks', visible: false, span: 1 },
    { id: 'quickLinks', visible: false, span: 1 },
  ],
  shortcuts: DEFAULT_SHORTCUTS,
  shortcutsVisible: true,

  worldClocks: [
    { id: 'w1', label: 'Cupertino', timeZone: 'America/Los_Angeles' },
    { id: 'w2', label: 'Tokyo', timeZone: 'Asia/Tokyo' },
    { id: 'w3', label: 'Sydney', timeZone: 'Australia/Sydney' },
    { id: 'w4', label: 'Paris', timeZone: 'Europe/Paris' },
  ],

  weather: { enabled: true, unit: 'celsius', place: null },

  siteIconsFromSite: true,

  grants: { topSites: false, bookmarks: false, history: false, favicon: false },
});

/** Deep-merges stored settings over defaults so new keys appear on upgrade. */
export function migrate(stored: unknown): Settings {
  const base = defaultSettings();
  if (!stored || typeof stored !== 'object') return base;
  const s = stored as Partial<Settings>;
  const merged: Settings = {
    ...base,
    ...s,
    clock: { ...base.clock, ...(s.clock ?? {}) },
    search: { ...base.search, ...(s.search ?? {}) },
    dock: { ...base.dock, ...(s.dock ?? {}) },
    weather: { ...base.weather, ...(s.weather ?? {}) },
    grants: { ...base.grants, ...(s.grants ?? {}) },
    wallpaper: { ...base.wallpaper, ...(s.wallpaper ?? {}) },
  };
  // Keep the widget list in sync with the widgets this build actually ships.
  const known = new Map(merged.widgets.map((w) => [w.id, w]));
  merged.widgets = base.widgets.map((w) => known.get(w.id) ?? w);
  for (const w of (s.widgets ?? [])) {
    const i = merged.widgets.findIndex((x) => x.id === w.id);
    if (i > -1) merged.widgets.splice(i, 1, { ...merged.widgets[i], ...w });
  }
  // Preserve the stored ordering of widgets the user has rearranged.
  if (Array.isArray(s.widgets) && s.widgets.length) {
    const order = new Map(s.widgets.map((w, i) => [w.id, i]));
    merged.widgets.sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
  }
  merged.version = SETTINGS_VERSION;
  return merged;
}
