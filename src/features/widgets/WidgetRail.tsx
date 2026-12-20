import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useSettings } from '@/store/settings';
import { stagger } from '@/lib/motion';
import type { WidgetId } from '@/lib/types';
import { WeatherWidget } from './WeatherWidget';
import { CalendarWidget } from './CalendarWidget';
import { WorldClockWidget } from './WorldClockWidget';
import { NotesWidget } from './NotesWidget';
import { RemindersWidget } from './RemindersWidget';
import { BookmarksWidget, QuickLinksWidget, TopSitesWidget } from './LinkListWidget';
import './widgets.css';

const REGISTRY: Record<WidgetId, (p: { span: 1 | 2 }) => JSX.Element> = {
  weather: WeatherWidget,
  calendar: CalendarWidget,
  worldClock: WorldClockWidget,
  notes: NotesWidget,
  reminders: RemindersWidget,
  topSites: TopSitesWidget,
  bookmarks: BookmarksWidget,
  quickLinks: QuickLinksWidget,
};

export const WIDGET_NAMES: Record<WidgetId, string> = {
  weather: 'Weather',
  calendar: 'Calendar',
  worldClock: 'World Clock',
  notes: 'Notes',
  reminders: 'Reminders',
  topSites: 'Frequently Visited',
  bookmarks: 'Bookmarks',
  quickLinks: 'Quick Links',
};

/**
 * The two-column widget rail. Widgets are reordered by dragging one onto
 * another; `layout` on each card makes the resulting shuffle animate rather
 * than snap.
 */
export function WidgetRail() {
  const { settings, update } = useSettings();
  const visible = settings.widgets.filter((w) => w.visible);
  const dragFrom = useRef<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  if (!visible.length) return null;

  const reorder = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const list = [...settings.widgets];
    const from = list.findIndex((w) => w.id === fromId);
    const to = list.findIndex((w) => w.id === toId);
    if (from < 0 || to < 0) return;
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);
    update({ widgets: list });
  };

  return (
    <motion.div
      className="rail"
      variants={stagger(0.05)}
      initial="hidden"
      animate="shown"
      aria-label="Widgets"
    >
      {visible.map((w) => {
        const Component = REGISTRY[w.id];
        return (
          <div
            key={w.id}
            className={`rail-slot${over === w.id ? ' is-over' : ''}`}
            style={{ gridColumn: `span ${w.span}` }}
            draggable
            onDragStart={() => (dragFrom.current = w.id)}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(w.id);
            }}
            onDragLeave={() => setOver((v) => (v === w.id ? null : v))}
            onDrop={(e) => {
              e.preventDefault();
              if (dragFrom.current) reorder(dragFrom.current, w.id);
              dragFrom.current = null;
              setOver(null);
            }}
            onDragEnd={() => {
              dragFrom.current = null;
              setOver(null);
            }}
          >
            <Component span={w.span} />
          </div>
        );
      })}
    </motion.div>
  );
}
