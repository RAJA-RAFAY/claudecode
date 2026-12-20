import { useId } from 'react';
import { motion, LayoutGroup } from 'motion/react';
import { springControl } from '@/lib/motion';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  value: T;
  options: Option<T>[];
  onChange: (next: T) => void;
  label: string;
}

/** macOS segmented control; the selected thumb slides with a shared layout id. */
export function Segmented<T extends string>({ value, options, onChange, label }: Props<T>) {
  const group = useId();
  return (
    <LayoutGroup id={group}>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              className="seg-item"
              onClick={() => onChange(o.value)}
            >
              {active && (
                <motion.span
                  layoutId="seg-thumb"
                  className="seg-thumb"
                  style={{ insetInline: 0 }}
                  transition={springControl}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>{o.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
