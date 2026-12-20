/* =============================================================================
   Motion primitives
   ---------------------------------------------------------------------------
   Apple's interface motion is nearly all critically-damped spring: things
   arrive quickly and settle without visible overshoot. These presets encode
   that, graded by how much mass the moving thing should appear to have.
   ========================================================================== */
import type { Transition, Variants } from 'motion/react';

/** Panels and sheets: the heaviest thing that moves. */
export const springPanel: Transition = { type: 'spring', stiffness: 420, damping: 38, mass: 0.9 };
/** Popovers, menus, widgets. */
export const springPopover: Transition = { type: 'spring', stiffness: 520, damping: 36, mass: 0.7 };
/** Small controls: toggles, knobs, chips. */
export const springControl: Transition = { type: 'spring', stiffness: 700, damping: 34, mass: 0.5 };
/** Press feedback: fast enough to feel like the surface itself compressing. */
export const springPress: Transition = { type: 'spring', stiffness: 900, damping: 40, mass: 0.4 };
/** Opacity-only crossfades, where a spring would feel mushy. */
export const easeFade: Transition = { duration: 0.22, ease: [0.22, 1, 0.36, 1] };

/** A popover growing from its anchor. */
export const popoverVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: -6, filter: 'blur(6px)' },
  shown: { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', transition: springPopover },
  exit: { opacity: 0, scale: 0.96, y: -4, filter: 'blur(4px)', transition: { duration: 0.14 } },
};

/** A panel sliding in from the right edge, as the control centre does. */
export const panelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, x: 16, filter: 'blur(10px)' },
  shown: { opacity: 1, scale: 1, x: 0, filter: 'blur(0px)', transition: springPanel },
  exit: { opacity: 0, scale: 0.97, x: 10, filter: 'blur(8px)', transition: { duration: 0.16 } },
};

/** Staggered entrance for a group of tiles. */
export const stagger = (delay = 0.04): Variants => ({
  hidden: {},
  shown: { transition: { staggerChildren: delay, delayChildren: 0.05 } },
});

export const riseIn: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  shown: { opacity: 1, y: 0, scale: 1, transition: springPopover },
};

/** Press scale shared by every interactive glass surface. */
export const pressable = { whileTap: { scale: 0.97 }, transition: springPress } as const;
