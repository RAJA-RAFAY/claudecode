import { motion } from 'motion/react';
import { PanelRight, Search, SlidersHorizontal } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { useNow } from '@/lib/hooks';
import { Tooltip } from '@/ui/Tooltip';
import { openSidePanel } from '@/lib/browser';

interface Props {
  onOpenControlCentre: () => void;
  controlCentreOpen: boolean;
}

/**
 * A macOS-style menu bar across the top of the new tab.
 *
 * This is GlassOS's own bar on its own page. An extension cannot restyle the
 * browser's real menus, tab strip or window frame, and this does not pretend
 * to. It carries the status items that belong to GlassOS itself.
 */
export function MenuBar({ onOpenControlCentre, controlCentreOpen }: Props) {
  const { settings } = useSettings();
  const now = useNow(false);

  const time = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: settings.clock.format === '12h',
  }).format(now);

  return (
    <motion.div
      className="menubar"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="menubar-left">
        <span className="menubar-brand">GlassOS</span>
        <span className="menubar-item">File</span>
        <span className="menubar-item">View</span>
        <span className="menubar-item">Window</span>
      </div>

      <div className="menubar-right">
        <Tooltip label="Focus search  ⌘K">
          <button
            type="button"
            className="menubar-btn"
            aria-label="Focus the search field"
            onClick={() => document.querySelector<HTMLInputElement>('.search-input')?.focus()}
          >
            <Search size={15} strokeWidth={2.2} />
          </button>
        </Tooltip>
        <Tooltip label="Side panel">
          <button
            type="button"
            className="menubar-btn"
            aria-label="Open the side panel"
            onClick={() => void openSidePanel()}
          >
            <PanelRight size={15} strokeWidth={2.2} />
          </button>
        </Tooltip>
        <Tooltip label="Control Centre">
          <button
            type="button"
            className="menubar-btn"
            aria-label="Control Centre"
            aria-expanded={controlCentreOpen}
            data-active={controlCentreOpen}
            onClick={onOpenControlCentre}
          >
            <SlidersHorizontal size={15} strokeWidth={2.2} />
          </button>
        </Tooltip>
        <span className="menubar-clock t-num">{time}</span>
      </div>
    </motion.div>
  );
}
