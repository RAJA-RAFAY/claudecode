import { Minus, Plus, X } from 'lucide-react';

interface Props {
  onClose?: () => void;
  onMinimize?: () => void;
  onZoom?: () => void;
}

/**
 * The macOS window buttons. Used on surfaces GlassOS genuinely owns (the
 * settings window and side-panel header), never to imply control over the
 * browser's real window frame, which an extension cannot style.
 */
export function TrafficLights({ onClose, onMinimize, onZoom }: Props) {
  return (
    <div className="lights">
      <button
        type="button"
        className="light light--close"
        aria-label="Close"
        onClick={onClose}
        disabled={!onClose}
      >
        <X size={8} strokeWidth={3} color="#4d0000" />
      </button>
      <button
        type="button"
        className="light light--min"
        aria-label="Minimise"
        onClick={onMinimize}
        disabled={!onMinimize}
      >
        <Minus size={8} strokeWidth={3} color="#5a3c00" />
      </button>
      <button
        type="button"
        className="light light--zoom"
        aria-label="Zoom"
        onClick={onZoom}
        disabled={!onZoom}
      >
        <Plus size={8} strokeWidth={3} color="#00400d" />
      </button>
    </div>
  );
}
