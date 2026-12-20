import { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Blend, Check, Image as ImageIcon, LayoutGrid, Moon, Settings2, Sparkles, Sun,
  SunMoon, Waves, Zap,
} from 'lucide-react';
import { useSettings } from '@/store/settings';
import { useDismiss, useFocusTrap } from '@/lib/hooks';
import { panelVariants } from '@/lib/motion';
import { Slider } from '@/ui/Slider';
import { Switch } from '@/ui/Switch';
import { WALLPAPERS, wallpaperById } from '@/lib/wallpapers';
import { WIDGET_NAMES } from '@/features/widgets/WidgetRail';
import { openOptions } from '@/lib/browser';
import type { ThemeMode, WidgetId } from '@/lib/types';
import './control-center.css';

const APPEARANCE: Array<{ value: ThemeMode; label: string; Icon: typeof Sun }> = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'auto', label: 'Auto', Icon: SunMoon },
];

const QUICK_WALLPAPERS = ['tahoe-dawn', 'sequoia-tide', 'aurora-mint', 'sierra-dusk', 'ventura-sky', 'graphite'];

interface Props {
  open: boolean;
  onClose: () => void;
  /** Where the panel should sit; the popup renders it inline instead. */
  variant?: 'floating' | 'inline';
}

/**
 * The Control Centre.
 *
 * Every control here writes straight to the settings store, which means the
 * change is visible behind the panel as it happens, so dragging the glass slider
 * re-renders the material under your finger.
 */
export function ControlCenter({ open, onClose, variant = 'floating' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(variant === 'floating' && open, onClose, ref);
  useFocusTrap(variant === 'floating' && open, ref);

  const body = <ControlCentreBody />;

  if (variant === 'inline') return <div className="cc cc--inline">{body}</div>;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="false"
          aria-label="Control Centre"
          className="cc glass glass--primary"
          variants={panelVariants}
          initial="hidden"
          animate="shown"
          exit="exit"
        >
          {body}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Shared between the floating panel and the toolbar popup. */
export function ControlCentreBody() {
  const { settings, update, theme } = useSettings();

  const setWidget = (id: WidgetId, visible: boolean) =>
    update({ widgets: settings.widgets.map((w) => (w.id === id ? { ...w, visible } : w)) });

  return (
    <>
      {/* Appearance */}
      <div className="cc-tile cc-tile--wide">
        <span className="cc-tile-label">Appearance</span>
        <div className="cc-appearance" role="radiogroup" aria-label="Appearance">
          {APPEARANCE.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={settings.theme === value}
              className={`cc-appearance-btn${settings.theme === value ? ' is-on' : ''}`}
              onClick={() => update({ theme: value })}
            >
              <Icon size={17} strokeWidth={2} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        {settings.theme === 'auto' && (
          <label className="cc-inline-row">
            <span>Follow the wallpaper, not the system</span>
            <Switch
              size="sm"
              checked={settings.tintUiToWallpaper}
              onChange={(v) => update({ tintUiToWallpaper: v })}
              label="Follow the wallpaper instead of the system appearance"
            />
          </label>
        )}
      </div>

      {/* Material */}
      <div className="cc-slider">
        <span className="cc-slider-label">Glass</span>
        <Slider
          variant="capsule"
          label="Glass intensity"
          min={0.4}
          max={1.4}
          step={0.05}
          value={settings.glassIntensity}
          onChange={(v) => update({ glassIntensity: v })}
          leading={<Blend size={17} />}
          trailing={<Sparkles size={15} />}
          format={(v) => `${Math.round(v * 100)} per cent`}
        />
      </div>

      <div className="cc-slider">
        <span className="cc-slider-label">Blur</span>
        <Slider
          variant="capsule"
          label="Background blur"
          min={0}
          max={1.6}
          step={0.05}
          value={settings.blurIntensity}
          onChange={(v) => update({ blurIntensity: v })}
          leading={<Waves size={17} />}
          trailing={<Waves size={15} />}
          format={(v) => `${Math.round(v * 100)} per cent`}
        />
      </div>

      {/* Motion + dock */}
      <div className="cc-pair">
        <button
          type="button"
          className={`cc-round${settings.motion === 'full' ? ' is-on' : ''}`}
          aria-pressed={settings.motion === 'full'}
          onClick={() => update({ motion: settings.motion === 'full' ? 'reduced' : 'full' })}
        >
          <Zap size={18} strokeWidth={2} aria-hidden="true" />
          <span>{settings.motion === 'full' ? 'Full Motion' : settings.motion === 'reduced' ? 'Reduced' : 'No Motion'}</span>
        </button>
        <button
          type="button"
          className={`cc-round${settings.dock.visible ? ' is-on' : ''}`}
          aria-pressed={settings.dock.visible}
          onClick={() => update({ dock: { ...settings.dock, visible: !settings.dock.visible } })}
        >
          <LayoutGrid size={18} strokeWidth={2} aria-hidden="true" />
          <span>Dock</span>
        </button>
      </div>

      {/* Wallpaper */}
      <div className="cc-tile">
        <span className="cc-tile-label">
          <ImageIcon size={12} aria-hidden="true" /> Wallpaper
        </span>
        <ul className="cc-wallpapers">
          {QUICK_WALLPAPERS.map((id) => {
            const w = wallpaperById(id);
            const active = settings.wallpaper.kind === 'preset' && settings.wallpaper.id === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  className={`cc-swatch${active ? ' is-on' : ''}`}
                  style={{ background: w.css }}
                  aria-label={w.name}
                  aria-pressed={active}
                  onClick={() => update({ wallpaper: { kind: 'preset', id } })}
                >
                  {active && <Check size={13} strokeWidth={3} />}
                </button>
              </li>
            );
          })}
        </ul>
        <span className="cc-hint">
          {settings.wallpaper.kind === 'custom'
            ? 'Custom image'
            : wallpaperById(settings.wallpaper.id).name}
          {' · '}
          {WALLPAPERS.length} presets in Settings
        </span>
      </div>

      {/* Widgets */}
      <div className="cc-tile">
        <span className="cc-tile-label">Widgets</span>
        <ul className="cc-chips">
          {settings.widgets.map((w) => (
            <li key={w.id}>
              <button
                type="button"
                className={`cc-chip${w.visible ? ' is-on' : ''}`}
                aria-pressed={w.visible}
                onClick={() => setWidget(w.id, !w.visible)}
              >
                {WIDGET_NAMES[w.id]}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="cc-footer" onClick={openOptions}>
        <Settings2 size={15} strokeWidth={2} aria-hidden="true" />
        Settings…
        <span className="cc-footer-theme">{theme === 'dark' ? 'Dark' : 'Light'}</span>
      </button>
    </>
  );
}
