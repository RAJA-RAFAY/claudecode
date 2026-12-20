import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Widget } from './Widget';
import { useReminders } from '@/store/collections';

/** A short checklist, in the shape of the macOS Reminders widget. */
export function RemindersWidget({ span }: { span: 1 | 2 }) {
  const { reminders, add, toggle, remove } = useReminders();
  const [draft, setDraft] = useState('');
  const open = reminders.filter((r) => !r.done);

  return (
    <Widget
      span={span}
      label="Reminders"
      title="Reminders"
      trailing={<span className="widget-count t-num">{open.length}</span>}
    >
      <ul className="rm-list">
        {reminders.slice(0, 6).map((r) => (
          <li key={r.id} className="rm-item">
            <button
              type="button"
              role="checkbox"
              aria-checked={r.done}
              aria-label={r.text}
              className={`rm-box${r.done ? ' is-done' : ''}`}
              onClick={() => toggle(r.id)}
            >
              {r.done && <Check size={11} strokeWidth={3.4} />}
            </button>
            <span className={`rm-text truncate${r.done ? ' is-done' : ''}`}>{r.text}</span>
            <button
              type="button"
              className="rm-del"
              aria-label={`Delete ${r.text}`}
              onClick={() => remove(r.id)}
            >
              ×
            </button>
          </li>
        ))}
        {reminders.length === 0 && <li className="widget-empty">Nothing yet.</li>}
      </ul>

      <form
        className="rm-add"
        onSubmit={(e) => {
          e.preventDefault();
          add(draft);
          setDraft('');
        }}
      >
        <Plus size={14} aria-hidden="true" />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="New reminder"
          aria-label="New reminder"
          maxLength={80}
        />
      </form>
    </Widget>
  );
}
