import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Segmented } from '@/ui/Segmented';
import { Switch } from '@/ui/Switch';
import type { ClockFormat, DateStyle } from '@/lib/types';

export function ClockPane() {
  const { settings, update } = useSettings();
  const c = settings.clock;
  const set = (patch: Partial<typeof c>) => update({ clock: { ...c, ...patch } });

  return (
    <>
      <Group title="Clock">
        <Row title="Show the clock">
          <Switch checked={c.visible} onChange={(v) => set({ visible: v })} label="Show the clock" />
        </Row>
        <Row title="Time format">
          <Segmented<ClockFormat>
            label="Time format"
            value={c.format}
            onChange={(v) => set({ format: v })}
            options={[
              { value: '12h', label: '12-hour' },
              { value: '24h', label: '24-hour' },
            ]}
          />
        </Row>
        <Row title="Show seconds" sub="Updates every second rather than every minute.">
          <Switch checked={c.seconds} onChange={(v) => set({ seconds: v })} label="Show seconds" />
        </Row>
      </Group>

      <Group title="Date">
        <Row title="Date style">
          <Segmented<DateStyle>
            label="Date style"
            value={c.dateStyle}
            onChange={(v) => set({ dateStyle: v })}
            options={[
              { value: 'full', label: 'Full' },
              { value: 'medium', label: 'Medium' },
              { value: 'short', label: 'Short' },
              { value: 'none', label: 'Hidden' },
            ]}
          />
        </Row>
      </Group>

      <Group title="Greeting">
        <Row title="Show a greeting" sub="Good morning, afternoon or evening, by the local clock.">
          <Switch
            checked={settings.greeting}
            onChange={(v) => update({ greeting: v })}
            label="Show a greeting"
          />
        </Row>
        <Row title="Your name" sub="Stored on this device only.">
          <span className="field" style={{ inlineSize: 180 }}>
            <input
              value={settings.greetingName}
              onChange={(e) => update({ greetingName: e.target.value })}
              placeholder="Optional"
              maxLength={24}
              aria-label="Your name"
            />
          </span>
        </Row>
      </Group>

      <Group title="World clock">
        <Row
          title="Cities"
          sub="Shown by the World Clock widget. Time zones use your browser's own database."
          stacked
        >
          <ul className="wcz-list">
            {settings.worldClocks.map((city, i) => (
              <li key={city.id} className="wcz-row">
                <span className="field wcz-name">
                  <input
                    value={city.label}
                    aria-label={`City ${i + 1} name`}
                    onChange={(e) =>
                      update({
                        worldClocks: settings.worldClocks.map((c2) =>
                          c2.id === city.id ? { ...c2, label: e.target.value } : c2,
                        ),
                      })
                    }
                  />
                </span>
                <select
                  className="field wcz-zone"
                  value={city.timeZone}
                  aria-label={`City ${i + 1} time zone`}
                  onChange={(e) =>
                    update({
                      worldClocks: settings.worldClocks.map((c2) =>
                        c2.id === city.id ? { ...c2, timeZone: e.target.value } : c2,
                      ),
                    })
                  }
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </Row>
      </Group>
    </>
  );
}

/** A short, representative set rather than the full IANA list. */
const ZONES = [
  'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Madrid',
  'Europe/Moscow', 'Africa/Lagos', 'Africa/Johannesburg', 'Asia/Dubai', 'Asia/Karachi',
  'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Seoul',
  'Australia/Sydney', 'Pacific/Auckland', 'UTC',
];
