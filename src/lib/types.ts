/** Shared domain types for GlassOS. */

export type ThemeMode = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';
export type MotionLevel = 'full' | 'reduced' | 'off';
export type ClockFormat = '12h' | '24h';
export type DateStyle = 'full' | 'medium' | 'short' | 'none';
export type FontChoice = 'system' | 'rounded' | 'mono';
export type TempUnit = 'celsius' | 'fahrenheit';

export type WidgetId =
  | 'weather'
  | 'calendar'
  | 'worldClock'
  | 'notes'
  | 'bookmarks'
  | 'topSites'
  | 'quickLinks'
  | 'reminders';

export interface WidgetState {
  id: WidgetId;
  visible: boolean;
  /** Column span on the widget rail: 1 = half width, 2 = full width. */
  span: 1 | 2;
}

export interface Shortcut {
  id: string;
  title: string;
  url: string;
  /** Optional user-chosen tint for the generated tile. */
  hue?: number;
}

export interface SearchEngine {
  id: string;
  name: string;
  /** `%s` is replaced with the URL-encoded query. */
  template: string;
  /** Host used to render the engine's favicon. */
  host: string;
  /** OpenSearch-style suggestion endpoint returning the standard JSON array. */
  suggest?: string;
}

export interface Note {
  id: string;
  body: string;
  updatedAt: number;
}

export interface ReadingItem {
  id: string;
  title: string;
  url: string;
  addedAt: number;
  done: boolean;
}

export interface Reminder {
  id: string;
  text: string;
  done: boolean;
}

export interface WorldClockCity {
  id: string;
  label: string;
  timeZone: string;
}

export type WallpaperKind = 'preset' | 'custom' | 'solid';

export interface WallpaperChoice {
  kind: WallpaperKind;
  /** Preset id, or the IndexedDB key of an uploaded image. */
  id: string;
}

export interface WeatherSettings {
  enabled: boolean;
  unit: TempUnit;
  /** Null means "use the location the browser reports". */
  place: { name: string; lat: number; lon: number } | null;
}

export interface Settings {
  version: number;
  theme: ThemeMode;
  /** Follows the wallpaper's own tone when `theme` is 'auto'. */
  tintUiToWallpaper: boolean;
  motion: MotionLevel;
  glassIntensity: number; // 0.4 – 1.4
  blurIntensity: number;  // 0.0 – 1.6
  cornerScale: number;    // 0.6 – 1.3
  font: FontChoice;
  accentHue: number;

  wallpaper: WallpaperChoice;
  wallpaperDim: number;   // 0 – 0.65
  wallpaperBlur: number;  // 0 – 24 px

  greeting: boolean;
  greetingName: string;
  clock: { visible: boolean; format: ClockFormat; seconds: boolean; dateStyle: DateStyle };

  search: { engineId: string; suggestions: boolean; historyInline: boolean };
  dock: { visible: boolean; magnify: boolean };

  widgets: WidgetState[];
  shortcuts: Shortcut[];
  shortcutsVisible: boolean;
  worldClocks: WorldClockCity[];
  weather: WeatherSettings;

  /**
   * Ask each site for its own icon, giving sharp icons even for sites the
   * browser has never cached. The request reaches that site and no one else.
   */
  siteIconsFromSite: boolean;

  /** Opt-in; GlassOS never reads history or bookmarks without these. */
  grants: { topSites: boolean; bookmarks: boolean; history: boolean; favicon: boolean };
}
