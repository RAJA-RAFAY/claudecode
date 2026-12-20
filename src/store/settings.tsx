/* =============================================================================
   Settings store
   A small context + useSyncExternalStore pairing rather than a state library:
   the surface is tiny, and every GlassOS page (new tab, popup, side panel,
   options) shares one instance that stays in step through storage events.
   ========================================================================== */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MotionConfig } from 'motion/react';
import type { MotionLevel, ResolvedTheme, Settings } from '@/lib/types';
import { load, save, watch } from '@/lib/storage';
import { hasPermission } from '@/lib/browser';
import { SETTINGS_KEY, defaultSettings, migrate } from './defaults';
import { wallpaperById } from '@/lib/wallpapers';

interface Ctx {
  settings: Settings;
  ready: boolean;
  /** Patch is shallow at the top level; nested objects are replaced whole. */
  update: (patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => void;
  reset: () => void;
  theme: ResolvedTheme;
  /**
   * The motion level actually in force. The operating system's
   * "reduce motion" preference is a floor, not a suggestion: it can only ever
   * make GlassOS calmer than the in-app setting, never livelier.
   */
  effectiveMotion: MotionLevel;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);
  const [systemDark, setSystemDark] = useState(
    () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const [systemReducedMotion, setSystemReducedMotion] = useState(
    () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  // Writes are debounced so dragging a slider does not hammer storage.
  const pending = useRef<number | null>(null);
  const latest = useRef(settings);

  useEffect(() => {
    let alive = true;
    void load<unknown>(SETTINGS_KEY, null).then((stored) => {
      if (!alive) return;
      const next = migrate(stored);
      latest.current = next;
      setSettings(next);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // The browser is the authority on permissions, not our stored copy: the
  // user can revoke one in browser settings without GlassOS being told. Once
  // the settings have loaded, reconcile the record against reality.
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    void hasPermission(['favicon']).then((ok) => {
      if (!alive) return;
      setSettings((prev) =>
        prev.grants.favicon === ok ? prev : { ...prev, grants: { ...prev.grants, favicon: ok } },
      );
    });
    return () => {
      alive = false;
    };
  }, [ready]);

  // Another GlassOS surface changed something: adopt it without writing back.
  useEffect(
    () =>
      watch(SETTINGS_KEY, (value) => {
        const next = migrate(value);
        if (JSON.stringify(next) === JSON.stringify(latest.current)) return;
        latest.current = next;
        setSettings(next);
      }),
    [],
  );

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const onDark = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    const onCalm = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    dark.addEventListener('change', onDark);
    calm.addEventListener('change', onCalm);
    return () => {
      dark.removeEventListener('change', onDark);
      calm.removeEventListener('change', onCalm);
    };
  }, []);

  const update = useCallback<Ctx['update']>((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) };
      latest.current = next;
      if (pending.current) window.clearTimeout(pending.current);
      pending.current = window.setTimeout(() => void save(SETTINGS_KEY, latest.current), 180);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    const next = defaultSettings();
    latest.current = next;
    setSettings(next);
    void save(SETTINGS_KEY, next);
  }, []);

  // The CSS `@media (prefers-reduced-motion)` rule in tokens.css cannot win
  // here, because the store writes --gos-motion as an inline style and inline
  // styles beat any stylesheet rule. So the preference is resolved in JS and
  // folded into the value that gets written.
  const effectiveMotion: MotionLevel =
    settings.motion === 'off' || systemReducedMotion ? 'off' : settings.motion;

  /**
   * How light or dark the backdrop itself is. This is *not* the UI theme:
   * a user can run light chrome over a dark wallpaper. Text that sits
   * directly on the wallpaper (the clock, the shortcut labels) has to read
   * against the backdrop, so it keys off this instead.
   */
  const wallpaperTone: ResolvedTheme = useMemo(() => {
    if (settings.wallpaper.kind === 'custom') return 'dark'; // photos: assume busy
    return wallpaperById(settings.wallpaper.id).tone;
  }, [settings.wallpaper]);

  // Resolve the effective theme. 'auto' follows the OS, unless the user has
  // asked the UI to take its cue from the wallpaper's own tone instead.
  const theme: ResolvedTheme = useMemo(() => {
    if (settings.theme !== 'auto') return settings.theme;
    if (settings.tintUiToWallpaper && settings.wallpaper.kind === 'preset') {
      return wallpaperById(settings.wallpaper.id).tone;
    }
    if (settings.tintUiToWallpaper && settings.wallpaper.kind === 'custom') return 'dark';
    return systemDark ? 'dark' : 'light';
  }, [settings.theme, settings.tintUiToWallpaper, settings.wallpaper, systemDark]);

  // Project the settings onto the document as CSS variables and data
  // attributes. Every visual knob in the product lands here.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.wallpaperTone = wallpaperTone;
    root.dataset.motion = effectiveMotion === 'off' ? 'off' : 'on';
    root.dataset.font = settings.font;
    root.style.setProperty('--gos-glass', String(settings.glassIntensity));
    root.style.setProperty('--gos-blur', String(settings.blurIntensity));
    root.style.setProperty(
      '--gos-motion',
      String(effectiveMotion === 'off' ? 0.001 : effectiveMotion === 'reduced' ? 0.55 : 1),
    );
    root.style.setProperty('--gos-radius-scale', String(settings.cornerScale));
    root.style.setProperty('--accent-h', String(settings.accentHue));
    root.style.colorScheme = theme;
  }, [theme, wallpaperTone, effectiveMotion, settings.glassIntensity, settings.blurIntensity, settings.cornerScale, settings.accentHue, settings.font]);

  const value = useMemo<Ctx>(
    () => ({ settings, ready, update, reset, theme, effectiveMotion }),
    [settings, ready, update, reset, theme, effectiveMotion],
  );

  return (
    <SettingsContext.Provider value={value}>
      {/* 'always' hard-disables Framer's animations; 'user' leaves it reading
          the OS preference itself, which keeps the two layers in agreement. */}
      <MotionConfig reducedMotion={effectiveMotion === 'off' ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </SettingsContext.Provider>
  );
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
