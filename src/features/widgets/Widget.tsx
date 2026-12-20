import { forwardRef, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { riseIn } from '@/lib/motion';

interface Props {
  title?: string;
  trailing?: ReactNode;
  children: ReactNode;
  span?: 1 | 2;
  /** Removes the inner padding, for widgets that paint to the edge. */
  bleed?: boolean;
  className?: string;
  label: string;
}

/** The shared glass card every widget sits in. */
export const Widget = forwardRef<HTMLDivElement, Props>(function Widget(
  { title, trailing, children, span = 1, bleed, className = '', label },
  ref,
) {
  return (
    <motion.section
      ref={ref}
      variants={riseIn}
      layout
      aria-label={label}
      className={`widget glass glass--secondary ${bleed ? 'widget--bleed' : ''} ${className}`}
      style={{ gridColumn: `span ${span}` }}
    >
      {(title || trailing) && (
        <header className="widget-head">
          {title && <h2 className="widget-title">{title}</h2>}
          {trailing}
        </header>
      )}
      {children}
    </motion.section>
  );
});
