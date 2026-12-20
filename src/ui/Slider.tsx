import { useCallback, useId, useRef, type ReactNode } from 'react';

interface Props {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
  label: string;
  /** 'capsule' is the large Control-Centre style you drag directly. */
  variant?: 'line' | 'capsule';
  leading?: ReactNode;
  trailing?: ReactNode;
  format?: (v: number) => string;
}

/**
 * Pointer-driven slider. Built on a real ARIA slider rather than
 * `<input type=range>` so the macOS capsule variant is possible without
 * fighting native shadow DOM, with full keyboard support kept intact.
 */
export function Slider({
  value,
  min = 0,
  max = 1,
  step = 0.01,
  onChange,
  label,
  variant = 'line',
  leading,
  trailing,
  format,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;

  const setFromPointer = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const raw = min + ratio * (max - min);
      const snapped = Math.round(raw / step) * step;
      // Re-round to the step's own precision, or floats leak into the label.
      const decimals = (String(step).split('.')[1] ?? '').length;
      onChange(Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals)));
    },
    [min, max, step, onChange],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setFromPointer(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.buttons !== 1) return;
    setFromPointer(e.clientX);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = (max - min) / 10;
    const map: Record<string, number> = {
      ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step,
      PageUp: big, PageDown: -big,
    };
    if (e.key === 'Home') { e.preventDefault(); onChange(min); return; }
    if (e.key === 'End') { e.preventDefault(); onChange(max); return; }
    const delta = map[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    const decimals = (String(step).split('.')[1] ?? '').length;
    onChange(Number(Math.min(max, Math.max(min, value + delta)).toFixed(decimals)));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format ? format(value) : undefined}
      aria-labelledby={id}
      className={`sl${variant === 'capsule' ? ' sl--capsule' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
    >
      {variant === 'line' && leading && <span className="sl-icon">{leading}</span>}
      <div className="sl-track" ref={trackRef}>
        <div className="sl-fill" style={{ width: `${pct}%` }} />
        {variant === 'capsule' && (
          <div className="sl-glyphs">
            <span>{leading}</span>
            <span>{trailing}</span>
          </div>
        )}
        {variant === 'line' && <div className="sl-knob" style={{ left: `${pct}%` }} />}
      </div>
      {variant === 'line' && trailing && <span className="sl-icon">{trailing}</span>}
    </div>
  );
}
