import { useRef, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { PanelRight, Settings2, SlidersHorizontal } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { SiteTile } from '@/ui/SiteTile';
import { Tooltip } from '@/ui/Tooltip';
import { openOptions, openSidePanel, openUrl } from '@/lib/browser';
import { springPopover } from '@/lib/motion';
import './dock.css';

const BASE = 46;
const MAX = 74;
/** How far along the dock the magnification reaches, in pixels. */
const REACH = 112;

function DockItem({
  mouseX,
  magnify,
  label,
  onActivate,
  children,
}: {
  mouseX: MotionValue<number>;
  magnify: boolean;
  label: string;
  onActivate: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  // Distance from the pointer to this item's centre, in pixels.
  const distance = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || x === Number.POSITIVE_INFINITY) return REACH;
    return Math.abs(x - (box.left + box.width / 2));
  });

  const target = useTransform(distance, [0, REACH], [MAX, BASE], { clamp: true });
  const size = useSpring(target, { stiffness: 420, damping: 30, mass: 0.5 });
  const lift = useTransform(size, [BASE, MAX], [0, -9]);

  return (
    <Tooltip label={label} delay={260}>
      <motion.button
        ref={ref}
        type="button"
        className="dock-item"
        aria-label={label}
        onClick={onActivate}
        style={magnify ? { width: size, height: size, y: lift } : { width: BASE, height: BASE }}
        whileTap={{ scale: 0.86 }}
        transition={springPopover}
      >
        {children}
      </motion.button>
    </Tooltip>
  );
}

/**
 * A macOS-style dock.
 *
 * Magnification is driven by motion values rather than React state, so moving
 * the pointer along the dock does not re-render anything: it writes straight
 * to the compositor.
 */
export function Dock({ onOpenControlCentre }: { onOpenControlCentre: () => void }) {
  const { settings, effectiveMotion } = useSettings();
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);

  if (!settings.dock.visible) return null;
  const magnify = settings.dock.magnify && effectiveMotion === 'full';
  const pinned = settings.shortcuts.slice(0, 8);

  return (
    <motion.nav
      className="dock-wrap"
      initial={{ opacity: 0, y: 28, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
      aria-label="Dock"
    >
      <div
        className="dock glass glass--primary"
        onPointerMove={(e) => mouseX.set(e.clientX)}
        onPointerLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
      >
        {pinned.map((s) => (
          <DockItem
            key={s.id}
            mouseX={mouseX}
            magnify={magnify}
            label={s.title}
            onActivate={() => openUrl(s.url)}
          >
            <SiteTile url={s.url} title={s.title} size={BASE - 8} radius={11} />
          </DockItem>
        ))}

        <span className="dock-sep" aria-hidden="true" />

        <DockItem mouseX={mouseX} magnify={magnify} label="Control Centre" onActivate={onOpenControlCentre}>
          <span className="dock-glyph dock-glyph--cc">
            <SlidersHorizontal size={20} strokeWidth={2.2} />
          </span>
        </DockItem>
        <DockItem
          mouseX={mouseX}
          magnify={magnify}
          label="Side Panel"
          onActivate={() => void openSidePanel()}
        >
          <span className="dock-glyph dock-glyph--panel">
            <PanelRight size={20} strokeWidth={2.2} />
          </span>
        </DockItem>
        <DockItem mouseX={mouseX} magnify={magnify} label="Settings" onActivate={openOptions}>
          <span className="dock-glyph dock-glyph--settings">
            <Settings2 size={20} strokeWidth={2.2} />
          </span>
        </DockItem>
      </div>
    </motion.nav>
  );
}
