import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { Shortcut } from '@/lib/types';
import { springPanel } from '@/lib/motion';
import { useDismiss, useFocusTrap } from '@/lib/hooks';
import { hostOf } from '@/lib/browser';
import { SiteTile } from '@/ui/SiteTile';

interface Props {
  initial: Shortcut;
  isNew: boolean;
  onSave: (s: Shortcut) => void;
  onCancel: () => void;
}

/** A macOS-style modal sheet for adding or editing a shortcut. */
export function ShortcutDialog({ initial, isNew, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(initial.title);
  const [url, setUrl] = useState(initial.url);
  const ref = useRef<HTMLFormElement>(null);
  useDismiss(true, onCancel, ref);
  useFocusTrap(true, ref);

  const normalise = (raw: string) => {
    const v = raw.trim();
    if (!v) return '';
    return /^[a-z]+:\/\//i.test(v) ? v : `https://${v}`;
  };
  const finalUrl = normalise(url);
  const valid = (() => {
    try {
      return Boolean(new URL(finalUrl).hostname);
    } catch {
      return false;
    }
  })();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({ ...initial, title: title.trim() || hostOf(finalUrl), url: finalUrl });
  };

  return (
    <motion.div
      className="sheet-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.form
        ref={ref}
        className="sheet glass glass--primary"
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? 'Add shortcut' : 'Edit shortcut'}
        onSubmit={submit}
        initial={{ opacity: 0, scale: 0.94, y: -18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -10, transition: { duration: 0.15 } }}
        transition={springPanel}
      >
        <div className="sheet-head">
          <SiteTile url={valid ? finalUrl : 'https://example.com'} title={title} size={48} />
          <div>
            <h2 className="t-title">{isNew ? 'Add Shortcut' : 'Edit Shortcut'}</h2>
            <p className="t-caption">It appears on the new tab and in the dock.</p>
          </div>
        </div>

        <label className="sheet-row">
          <span className="sheet-label">Name</span>
          <span className="field">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={valid ? hostOf(finalUrl) : 'Optional'}
              maxLength={40}
            />
          </span>
        </label>

        <label className="sheet-row">
          <span className="sheet-label">Address</span>
          <span className={`field${url && !valid ? ' field--invalid' : ''}`}>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="example.com"
              spellCheck={false}
              autoComplete="off"
              // Focused on open: this is a modal sheet the user asked for,
              // and the address is the one field they came here to fill in.
              autoFocus
            />
          </span>
        </label>

        <div className="sheet-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn--accent" disabled={!valid}>
            {isNew ? 'Add' : 'Save'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
