import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clock3, Image as ImageIcon, Info, LayoutGrid, Link2, Palette, Search as SearchIcon,
  ShieldCheck,
} from 'lucide-react';
import { useSettings } from '@/store/settings';
import { TrafficLights } from '@/ui/TrafficLights';
import { easeFade } from '@/lib/motion';
import { AppearancePane } from './panes/AppearancePane';
import { WallpaperPane } from './panes/WallpaperPane';
import { WidgetsPane } from './panes/WidgetsPane';
import { SearchPane } from './panes/SearchPane';
import { ShortcutsPane } from './panes/ShortcutsPane';
import { ClockPane } from './panes/ClockPane';
import { PrivacyPane } from './panes/PrivacyPane';
import { AboutPane } from './panes/AboutPane';
import './settings.css';

const SECTIONS = [
  { id: 'appearance', label: 'Appearance', Icon: Palette, Pane: AppearancePane },
  { id: 'wallpaper', label: 'Wallpaper', Icon: ImageIcon, Pane: WallpaperPane },
  { id: 'widgets', label: 'Widgets', Icon: LayoutGrid, Pane: WidgetsPane },
  { id: 'search', label: 'Search', Icon: SearchIcon, Pane: SearchPane },
  { id: 'shortcuts', label: 'Shortcuts', Icon: Link2, Pane: ShortcutsPane },
  { id: 'clock', label: 'Clock & Date', Icon: Clock3, Pane: ClockPane },
  { id: 'privacy', label: 'Privacy', Icon: ShieldCheck, Pane: PrivacyPane },
  { id: 'about', label: 'About', Icon: Info, Pane: AboutPane },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

/** The full settings surface, laid out like a macOS System Settings window. */
export function Settings() {
  const { ready } = useSettings();
  const [active, setActive] = useState<SectionId>(() => {
    const hash = window.location.hash.replace('#', '');
    return (SECTIONS.find((s) => s.id === hash)?.id ?? 'appearance') as SectionId;
  });
  const [query, setQuery] = useState('');
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.location.hash = active;
    contentRef.current?.scrollTo({ top: 0 });
  }, [active]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? SECTIONS.filter((s) => s.label.toLowerCase().includes(q)) : SECTIONS;
  }, [query]);

  const Current = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0];

  return (
    <motion.div
      className="st glass glass--primary"
      initial={{ opacity: 0, scale: 0.985, y: 10 }}
      animate={{ opacity: ready ? 1 : 0, scale: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <nav className="st-side" aria-label="Settings sections">
        <div className="st-side-head">
          <TrafficLights onClose={() => window.close()} />
        </div>

        <label className="field st-search">
          <SearchIcon size={13} aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search settings"
          />
        </label>

        <ul className="st-nav">
          {shown.map(({ id, label, Icon }) => (
            <li key={id}>
              <button
                type="button"
                className={`st-nav-item${id === active ? ' is-active' : ''}`}
                aria-current={id === active ? 'page' : undefined}
                onClick={() => setActive(id)}
              >
                <span className={`st-nav-glyph st-nav-glyph--${id}`}>
                  <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
                </span>
                {label}
              </button>
            </li>
          ))}
          {!shown.length && <li className="st-nav-empty">No matches</li>}
        </ul>
      </nav>

      <div className="st-content scroll" ref={contentRef}>
        <header className="st-content-head">
          <h1 className="t-title">{Current.label}</h1>
        </header>
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={easeFade}
            className="st-pane"
          >
            <Current.Pane />
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
