import { ArrowDown, ArrowUp } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Switch } from '@/ui/Switch';
import { Segmented } from '@/ui/Segmented';
import { WIDGET_NAMES } from '@/features/widgets/WidgetRail';

const DESCRIPTIONS: Record<string, string> = {
  weather: 'Current conditions and the next few hours, from Open-Meteo.',
  calendar: 'A month at a glance.',
  worldClock: 'Analogue faces for the cities you choose.',
  notes: 'A scratchpad saved as you type.',
  reminders: 'A short checklist.',
  topSites: 'Your most-visited sites. Needs permission.',
  bookmarks: 'Your most recent bookmarks. Needs permission.',
  quickLinks: 'Your shortcut list, as a compact list.',
};

export function WidgetsPane() {
  const { settings, update } = useSettings();
  const list = settings.widgets;

  const move = (i: number, dir: -1 | 1) => {
    const to = i + dir;
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    const [m] = next.splice(i, 1);
    next.splice(to, 0, m);
    update({ widgets: next });
  };

  return (
    <>
      <Group title="Widgets">
        {list.map((w, i) => (
          <Row key={w.id} title={WIDGET_NAMES[w.id]} sub={DESCRIPTIONS[w.id]}>
            <div className="widgets-controls">
              <Segmented<'1' | '2'>
                label={`${WIDGET_NAMES[w.id]} width`}
                value={String(w.span) as '1' | '2'}
                onChange={(v) =>
                  update({
                    widgets: list.map((x) =>
                      x.id === w.id ? { ...x, span: Number(v) as 1 | 2 } : x,
                    ),
                  })
                }
                options={[
                  { value: '1', label: 'Half' },
                  { value: '2', label: 'Full' },
                ]}
              />
              <button
                type="button"
                className="iconbtn iconbtn--xs"
                aria-label={`Move ${WIDGET_NAMES[w.id]} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="iconbtn iconbtn--xs"
                aria-label={`Move ${WIDGET_NAMES[w.id]} down`}
                disabled={i === list.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={14} />
              </button>
              <Switch
                checked={w.visible}
                onChange={(v) =>
                  update({ widgets: list.map((x) => (x.id === w.id ? { ...x, visible: v } : x)) })
                }
                label={`Show ${WIDGET_NAMES[w.id]}`}
              />
            </div>
          </Row>
        ))}
      </Group>
      <p className="st-note">
        Widgets can also be rearranged by dragging them on the new tab.
      </p>
    </>
  );
}
