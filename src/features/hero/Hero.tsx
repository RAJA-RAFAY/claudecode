import { motion } from 'motion/react';
import { useSettings } from '@/store/settings';
import { useNow } from '@/lib/hooks';
import './hero.css';

function greetingFor(hour: number): string {
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 22) return 'Good evening';
  return 'Good night';
}

const DATE_OPTS: Record<string, Intl.DateTimeFormatOptions> = {
  full: { weekday: 'long', month: 'long', day: 'numeric' },
  medium: { weekday: 'short', month: 'short', day: 'numeric' },
  short: { month: 'numeric', day: 'numeric', year: '2-digit' },
};

/** The clock, date and greeting that sit above the search field. */
export function Hero() {
  const { settings } = useSettings();
  const { clock, greeting, greetingName } = settings;
  const now = useNow(clock.seconds);

  if (!clock.visible && !greeting) return null;

  const time = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    ...(clock.seconds ? { second: '2-digit' } : {}),
    hour12: clock.format === '12h',
  }).format(now);

  const date =
    clock.dateStyle === 'none'
      ? null
      : new Intl.DateTimeFormat(undefined, DATE_OPTS[clock.dateStyle]).format(now);

  const name = greetingName.trim();

  return (
    <motion.header
      className="hero"
      initial={{ opacity: 0, y: -14, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
    >
      {clock.visible && (
        <div className="hero-time on-media t-display" aria-label={`Time ${time}`}>
          {/* Split so the meridiem can sit smaller without a second font size
              fighting the tabular figures. */}
          {time.replace(/\s?(AM|PM)$/i, '')}
          {/\s?(AM|PM)$/i.test(time) && (
            <span className="hero-meridiem">{time.match(/(AM|PM)$/i)?.[0]}</span>
          )}
        </div>
      )}
      {date && <div className="hero-date on-media">{date}</div>}
      {greeting && (
        <div className="hero-greeting on-media">
          {greetingFor(now.getHours())}
          {name && <>, {name}</>}
        </div>
      )}
    </motion.header>
  );
}
