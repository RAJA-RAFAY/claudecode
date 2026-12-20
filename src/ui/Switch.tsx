import { motion } from 'motion/react';
import { springControl } from '@/lib/motion';

interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  size?: 'md' | 'sm';
}

/** macOS switch: the knob springs across and the track crossfades to accent. */
export function Switch({ checked, onChange, label, disabled, size = 'md' }: Props) {
  const travel = size === 'sm' ? 14 : 17;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-on={checked}
      data-disabled={disabled || undefined}
      className={`sw${size === 'sm' ? ' sw--sm' : ''}`}
      onClick={() => !disabled && onChange(!checked)}
    >
      <motion.span
        className="sw-knob"
        animate={{ x: checked ? travel : 0 }}
        transition={springControl}
      />
    </button>
  );
}
