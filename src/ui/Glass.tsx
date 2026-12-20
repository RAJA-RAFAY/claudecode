import { forwardRef, type ElementType, type HTMLAttributes, type ReactNode } from 'react';

export type GlassLevel = 'primary' | 'secondary' | 'subtle';

interface Props extends HTMLAttributes<HTMLElement> {
  level?: GlassLevel;
  /** Adds hover lift and press compression. */
  interactive?: boolean;
  /** Drops the cast shadow, for glass nested inside glass. */
  flat?: boolean;
  as?: ElementType;
  children?: ReactNode;
}

/**
 * The single entry point to the Liquid Glass materials. Components never
 * hand-roll a blur; they pick a hierarchy level here, which is what keeps the
 * whole interface reading as one material.
 */
export const Glass = forwardRef<HTMLElement, Props>(function Glass(
  { level = 'secondary', interactive, flat, as, className = '', children, ...rest },
  ref,
) {
  const Tag = (as ?? 'div') as ElementType;
  const cls = [
    'glass',
    `glass--${level}`,
    interactive && 'glass--interactive',
    flat && 'glass--flat',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Tag ref={ref} className={cls} {...rest}>
      {children}
    </Tag>
  );
});
