import { Blend, CaseSensitive, CornerDownRight, Waves, Zap } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Segmented } from '@/ui/Segmented';
import { Slider } from '@/ui/Slider';
import { Switch } from '@/ui/Switch';
import type { FontChoice, MotionLevel, ThemeMode } from '@/lib/types';

const ACCENTS = [
  { hue: 211, name: 'Blue' }, { hue: 280, name: 'Purple' }, { hue: 330, name: 'Pink' },
  { hue: 5, name: 'Red' }, { hue: 28, name: 'Orange' }, { hue: 45, name: 'Yellow' },
  { hue: 142, name: 'Green' }, { hue: 188, name: 'Teal' }, { hue: 225, name: 'Indigo' },
];

export function AppearancePane() {
  const { settings, update } = useSettings();

  return (
    <>
      <Group title="Theme">
        <Row title="Appearance" sub="Auto follows your system, or the wallpaper's own tone.">
          <Segmented<ThemeMode>
            label="Appearance"
            value={settings.theme}
            onChange={(v) => update({ theme: v })}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'auto', label: 'Auto' },
            ]}
          />
        </Row>
        <Row
          title="Match the wallpaper"
          sub="While set to Auto, take light or dark from the wallpaper rather than the system."
        >
          <Switch
            checked={settings.tintUiToWallpaper}
            onChange={(v) => update({ tintUiToWallpaper: v })}
            label="Match the wallpaper"
            disabled={settings.theme !== 'auto'}
          />
        </Row>
        <Row title="Accent colour" stacked>
          <ul className="accent-row">
            {ACCENTS.map((a) => (
              <li key={a.hue}>
                <button
                  type="button"
                  className={`accent${settings.accentHue === a.hue ? ' is-on' : ''}`}
                  style={{ background: `hsl(${a.hue} 100% 50%)` }}
                  aria-label={a.name}
                  aria-pressed={settings.accentHue === a.hue}
                  onClick={() => update({ accentHue: a.hue })}
                />
              </li>
            ))}
          </ul>
        </Row>
      </Group>

      <Group title="Material">
        <Row title="Glass intensity" sub="How present the translucent surfaces are." stacked>
          <Slider
            label="Glass intensity"
            min={0.4}
            max={1.4}
            step={0.05}
            value={settings.glassIntensity}
            onChange={(v) => update({ glassIntensity: v })}
            leading={<Blend size={14} />}
            trailing={<span className="slider-value t-num">{Math.round(settings.glassIntensity * 100)}%</span>}
            format={(v) => `${Math.round(v * 100)} per cent`}
          />
        </Row>
        <Row title="Background blur" sub="Set to zero for the best performance on older machines." stacked>
          <Slider
            label="Background blur"
            min={0}
            max={1.6}
            step={0.05}
            value={settings.blurIntensity}
            onChange={(v) => update({ blurIntensity: v })}
            leading={<Waves size={14} />}
            trailing={<span className="slider-value t-num">{Math.round(settings.blurIntensity * 100)}%</span>}
            format={(v) => `${Math.round(v * 100)} per cent`}
          />
        </Row>
        <Row title="Corner radius" stacked>
          <Slider
            label="Corner radius"
            min={0.6}
            max={1.3}
            step={0.05}
            value={settings.cornerScale}
            onChange={(v) => update({ cornerScale: v })}
            leading={<CornerDownRight size={14} />}
            trailing={<span className="slider-value t-num">{Math.round(settings.cornerScale * 100)}%</span>}
          />
        </Row>
      </Group>

      <Group title="Motion and type">
        <Row title="Animation" sub="Reduced keeps transitions but shortens them. Off removes them.">
          <Segmented<MotionLevel>
            label="Animation"
            value={settings.motion}
            onChange={(v) => update({ motion: v })}
            options={[
              { value: 'full', label: 'Full' },
              { value: 'reduced', label: 'Reduced' },
              { value: 'off', label: 'Off' },
            ]}
          />
        </Row>
        <Row title="Interface font">
          <Segmented<FontChoice>
            label="Interface font"
            value={settings.font}
            onChange={(v) => update({ font: v })}
            options={[
              { value: 'system', label: 'System' },
              { value: 'rounded', label: 'Rounded' },
              { value: 'mono', label: 'Mono' },
            ]}
          />
        </Row>
        <Row title="Dock" sub="A dock of your first eight shortcuts along the bottom of the new tab.">
          <Switch
            checked={settings.dock.visible}
            onChange={(v) => update({ dock: { ...settings.dock, visible: v } })}
            label="Show the dock"
          />
        </Row>
        <Row title="Dock magnification" sub="Icons grow as the pointer passes over them.">
          <Switch
            checked={settings.dock.magnify}
            onChange={(v) => update({ dock: { ...settings.dock, magnify: v } })}
            label="Dock magnification"
            disabled={!settings.dock.visible}
          />
        </Row>
      </Group>

      <p className="st-note">
        <Zap size={12} aria-hidden="true" /> If your system is set to reduce motion, GlassOS honours
        that regardless of the setting above.
        <CaseSensitive size={12} aria-hidden="true" /> Fonts come from your system; none are
        downloaded.
      </p>
    </>
  );
}
