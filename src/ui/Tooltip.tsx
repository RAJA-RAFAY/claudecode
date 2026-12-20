import { useRef, useState, type ReactElement, cloneElement } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';

interface Props {
  label: string;
  children: ReactElement<{
    onPointerEnter?: (e: React.PointerEvent) => void;
    onPointerLeave?: () => void;
    onFocus?: (e: React.FocusEvent) => void;
    onBlur?: () => void;
  }>;
  /** macOS waits before showing a tooltip; so do we. */
  delay?: number;
  placement?: 'top' | 'bottom';
}

/** Portal-rendered tooltip so it is never clipped by a scrolling parent. */
export function Tooltip({ label, children, delay = 450, placement = 'top' }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<number | null>(null);

  const show = (target: Element) => {
    const r = target.getBoundingClientRect();
    timer.current = window.setTimeout(
      () =>
        setPos({
          x: r.left + r.width / 2,
          y: placement === 'top' ? r.top - 8 : r.bottom + 8,
        }),
      delay,
    );
  };
  const hide = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setPos(null);
  };

  const child = cloneElement(children, {
    onPointerEnter: (e: React.PointerEvent) => {
      children.props.onPointerEnter?.(e);
      show(e.currentTarget as Element);
    },
    onPointerLeave: () => {
      children.props.onPointerLeave?.();
      hide();
    },
    onFocus: (e: React.FocusEvent) => {
      children.props.onFocus?.(e);
      show(e.currentTarget as Element);
    },
    onBlur: () => {
      children.props.onBlur?.();
      hide();
    },
  });

  return (
    <>
      {child}
      {createPortal(
        <AnimatePresence>
          {pos && (
            <motion.div
              className="tip glass glass--subtle"
              role="tooltip"
              initial={{ opacity: 0, y: placement === 'top' ? 4 : -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.1 } }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: pos.x,
                top: pos.y,
                translate: placement === 'top' ? '-50% -100%' : '-50% 0',
              }}
            >
              {label}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
