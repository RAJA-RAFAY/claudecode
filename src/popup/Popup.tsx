import { motion } from 'motion/react';
import { ExternalLink, PanelRight, Settings2 } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { ControlCentreBody } from '@/features/control-center/ControlCenter';
import { openOptions, openSidePanel, openUrl, has } from '@/lib/browser';
import { stagger } from '@/lib/motion';
import './popup.css';

/** The toolbar popup: the Control Centre, sized for a 360pt panel. */
export function Popup() {
  const { ready, theme } = useSettings();

  return (
    <motion.div
      className="pp"
      variants={stagger(0.03)}
      initial="hidden"
      animate={ready ? 'shown' : 'hidden'}
    >
      <header className="pp-head">
        <img src="/icons/icon-48.png" width={26} height={26} alt="" className="pp-mark" />
        <div className="pp-titles">
          <h1 className="pp-title">GlassOS</h1>
          <p className="pp-sub">{theme === 'dark' ? 'Dark appearance' : 'Light appearance'}</p>
        </div>
        <button type="button" className="iconbtn" aria-label="Open settings" onClick={openOptions}>
          <Settings2 size={16} />
        </button>
      </header>

      <div className="pp-body scroll">
        <ControlCentreBody />
      </div>

      <footer className="pp-foot">
        {(has.sidePanel() || has.sidebarAction()) && (
          <button type="button" className="btn btn--sm" onClick={() => void openSidePanel()}>
            <PanelRight size={13} /> Side panel
          </button>
        )}
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => openUrl('newtab.html', true)}
        >
          <ExternalLink size={13} /> New tab
        </button>
      </footer>
    </motion.div>
  );
}
