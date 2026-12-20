import { useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { popoverVariants } from '@/lib/motion';
import { useDismiss } from '@/lib/hooks';

interface Props {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Which corner the popover grows from. */
  align?: 'start' | 'end' | 'center';
  className?: string;
  label?: string;
}

/**
 * A floating glass surface anchored to its positioned parent. Dismisses on
 * outside press or Escape and animates from its anchor edge.
 */
export function Popover({ open, onClose, children, align = 'start', className = '', label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, onClose, ref);

  const origin =
    align === 'end' ? 'top right' : align === 'center' ? 'top center' : 'top left';
  const pos =
    align === 'end' ? { right: 0 } : align === 'center' ? { left: '50%' } : { left: 0 };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-label={label}
          className={`glass glass--secondary ${className}`}
          variants={popoverVariants}
          initial="hidden"
          animate="shown"
          exit="exit"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            transformOrigin: origin,
            ...pos,
            ...(align === 'center' ? { translate: '-50% 0' } : {}),
          }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
