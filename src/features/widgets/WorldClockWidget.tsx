import { useMemo } from 'react';
import { Widget } from './Widget';
import { useNow } from '@/lib/hooks';
import { useSettings } from '@/store/settings';

/** An analogue face, drawn as SVG so it stays crisp at any scale. */
function Face({ date, tz }: { date: Date; tz: string }) {
  const parts = useMemo(() => {
    const f = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(date);
    const get = (t: string) => Number(f.find((p) => p.type === t)?.value ?? 0);
    return { h: get('hour') % 12, m: get('minute'), s: get('second') };
  }, [date, tz]);

  const hourAngle = (parts.h + parts.m / 60) * 30;
  const minuteAngle = (parts.m + parts.s / 60) * 6;

  return (
    <svg viewBox="0 0 48 48" className="wc-face" aria-hidden="true">
      <circle cx="24" cy="24" r="22.5" className="wc-dial" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const r1 = i % 3 === 0 ? 16 : 18.5;
        return (
          <line
            key={i}
            x1={24 + Math.sin(a) * r1}
            y1={24 - Math.cos(a) * r1}
            x2={24 + Math.sin(a) * 20.5}
            y2={24 - Math.cos(a) * 20.5}
            className={i % 3 === 0 ? 'wc-tick wc-tick--major' : 'wc-tick'}
          />
        );
      })}
      <line x1="24" y1="24" x2="24" y2="12" className="wc-hand wc-hand--h"
        transform={`rotate(${hourAngle} 24 24)`} />
      <line x1="24" y1="24" x2="24" y2="7.5" className="wc-hand wc-hand--m"
        transform={`rotate(${minuteAngle} 24 24)`} />
      <circle cx="24" cy="24" r="1.6" className="wc-pin" />
    </svg>
  );
}

/** World clocks, with the day and UTC offset relative to the local zone. */
export function WorldClockWidget({ span }: { span: 1 | 2 }) {
  const now = useNow();
  const { settings } = useSettings();
  const localOffset = -new Date().getTimezoneOffset() / 60;

  const describeZone = (tz: string) => {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, timeZoneName: 'longOffset', hour: 'numeric', hour12: false,
    });
    const name = fmt.formatToParts(now).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+0';
    const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
    const offset = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) + Number(m[3] ?? 0) / 60) : 0;
    const delta = Math.round((offset - localOffset) * 10) / 10;

    const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now);
    const hereDay = new Intl.DateTimeFormat('en-CA').format(now);
    const day = localDay === hereDay ? 'Today' : localDay > hereDay ? 'Tomorrow' : 'Yesterday';
    return { day, delta: `${delta >= 0 ? '+' : ''}${delta}HRS` };
  };

  return (
    <Widget span={span} label="World clock" title="Clock" className="wc">
      <ul className="wc-list" style={{ gridTemplateColumns: `repeat(${span === 2 ? 4 : 2}, 1fr)` }}>
        {settings.worldClocks.slice(0, span === 2 ? 4 : 2).map((c) => {
          const info = describeZone(c.timeZone);
          const time = new Intl.DateTimeFormat(undefined, {
            timeZone: c.timeZone,
            hour: 'numeric',
            minute: '2-digit',
            hour12: settings.clock.format === '12h',
          }).format(now);
          return (
            <li key={c.id} className="wc-item">
              <Face date={now} tz={c.timeZone} />
              <span className="wc-city truncate">{c.label}</span>
              <span className="sr-only">{time}</span>
              <span className="wc-day">{info.day}</span>
              <span className="wc-offset t-num">{info.delta}</span>
            </li>
          );
        })}
      </ul>
    </Widget>
  );
}
