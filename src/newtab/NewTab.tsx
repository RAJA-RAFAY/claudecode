import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { Wallpaper } from '@/ui/Wallpaper';
import { MenuBar } from '@/features/menubar/MenuBar';
import { Hero } from '@/features/hero/Hero';
import { SearchField } from '@/features/search/SearchField';
import { Shortcuts } from '@/features/shortcuts/Shortcuts';
import { WidgetRail } from '@/features/widgets/WidgetRail';
import { Dock } from '@/features/dock/Dock';
import { ControlCenter } from '@/features/control-center/ControlCenter';
import { useSettings } from '@/store/settings';
import { load, save } from '@/lib/storage';
import './newtab.css';

export function NewTab() {
  const { ready } = useSettings();
  const [cc, setCc] = useState(false);
  const [hint, setHint] = useState(false);

  // The one-time welcome line, shown on the very first new tab only.
  useEffect(() => {
    void load<boolean>('seenHint', false).then((seen) => !seen && setHint(true));
  }, []);
  const dismissHint = useCallback(() => {
    setHint(false);
    void save('seenHint', true);
  }, []);

  // ⌥Space opens the Control Centre, mirroring the macOS menu-bar shortcut.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'Space') {
        e.preventDefault();
        setCc((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <Wallpaper />
      <a className="skip-link" href="#gos-search">
        Skip to search
      </a>

      {/* Nothing paints until the stored settings land, so the page never
          flashes the default wallpaper over the user's chosen one. */}
      <motion.div
        className="nt"
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.3 }}
      >
        <MenuBar onOpenControlCentre={() => setCc((v) => !v)} controlCentreOpen={cc} />

        <main className="nt-stage">
          <div className="nt-main">
            <Hero />
            <div id="gos-search" style={{ inlineSize: 'min(620px, 100%)' }}>
              <SearchField />
            </div>
            <Shortcuts />
          </div>
          <aside className="nt-aside">
            <WidgetRail />
          </aside>
        </main>

        <Dock onOpenControlCentre={() => setCc((v) => !v)} />
      </motion.div>

      <ControlCenter open={cc} onClose={() => setCc(false)} />

      <AnimatePresence>
        {hint && ready && (
          <motion.div
            className="nt-hint glass glass--secondary"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.8 }}
            role="status"
          >
            <span>
              Press <kbd className="search-kbd">⌘K</kbd> to search, or{' '}
              <kbd className="search-kbd">⌥Space</kbd> for the Control Centre.
            </span>
            <button type="button" className="iconbtn iconbtn--xs" aria-label="Dismiss" onClick={dismissHint}>
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
