import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Widget } from './Widget';
import { useNow } from '@/lib/hooks';

/** A month grid, matching the macOS Calendar widget's proportions. */
export function CalendarWidget({ span }: { span: 1 | 2 }) {
  const today = useNow();
  const [offset, setOffset] = useState(0);

  const view = useMemo(() => {
    const d = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const first = d.getDay();
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const cells: Array<number | null> = [
      ...Array<null>(first).fill(null),
      ...Array.from({ length: days }, (_, i) => i + 1),
    ];
    while (cells.length % 7) cells.push(null);
    return { date: d, cells };
  }, [today, offset]);

  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(
    view.date,
  );
  const shortMonth = new Intl.DateTimeFormat(undefined, { month: 'long' }).format(view.date);

  // Weekday initials in the user's locale, starting on Sunday as macOS does.
  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' });
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 8, 1 + i)));
  }, []);

  const isThisMonth =
    view.date.getMonth() === today.getMonth() && view.date.getFullYear() === today.getFullYear();

  return (
    <Widget
      span={span}
      label={`Calendar, ${monthLabel}`}
      trailing={
        <div className="widget-actions">
          <button type="button" className="iconbtn iconbtn--xs" aria-label="Previous month" onClick={() => setOffset((o) => o - 1)}>
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="iconbtn iconbtn--xs" aria-label="Next month" onClick={() => setOffset((o) => o + 1)}>
            <ChevronRight size={14} />
          </button>
        </div>
      }
      title={shortMonth.toUpperCase()}
      className="cal"
    >
      <div className="cal-grid" role="grid" aria-label={monthLabel}>
        {weekdays.map((w, i) => (
          <span key={i} className="cal-dow" role="columnheader" aria-label={w}>
            {w}
          </span>
        ))}
        {view.cells.map((n, i) =>
          n === null ? (
            <span key={`e${i}`} className="cal-day cal-day--empty" role="gridcell" />
          ) : (
            <span
              key={n}
              role="gridcell"
              className={`cal-day${isThisMonth && n === today.getDate() ? ' is-today' : ''}`}
              aria-current={isThisMonth && n === today.getDate() ? 'date' : undefined}
            >
              {n}
            </span>
          ),
        )}
      </div>
      {offset !== 0 && (
        <button type="button" className="btn btn--sm btn--ghost cal-today" onClick={() => setOffset(0)}>
          Today
        </button>
      )}
    </Widget>
  );
}
