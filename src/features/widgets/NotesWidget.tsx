import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Widget } from './Widget';
import { useNotes } from '@/store/collections';

/** A quick scratchpad, saved as you type. */
export function NotesWidget({ span }: { span: 1 | 2 }) {
  const { notes, add, edit, remove, ready } = useNotes();
  const [activeId, setActiveId] = useState<string | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const current = notes.find((n) => n.id === activeId) ?? notes[0] ?? null;

  useEffect(() => {
    if (!activeId && notes[0]) setActiveId(notes[0].id);
  }, [notes, activeId]);

  const createNote = () => {
    const id = add('');
    setActiveId(id);
    requestAnimationFrame(() => areaRef.current?.focus());
  };

  return (
    <Widget
      span={span}
      label="Notes"
      title="Notes"
      trailing={
        <div className="widget-actions">
          {current && (
            <button
              type="button"
              className="iconbtn iconbtn--xs"
              aria-label="Delete this note"
              onClick={() => {
                remove(current.id);
                setActiveId(null);
              }}
            >
              <Trash2 size={13} />
            </button>
          )}
          <button type="button" className="iconbtn iconbtn--xs" aria-label="New note" onClick={createNote}>
            <Plus size={14} />
          </button>
        </div>
      }
    >
      {!ready ? (
        <div className="widget-empty" aria-busy="true" />
      ) : !current ? (
        <button type="button" className="notes-blank" onClick={createNote}>
          Write something…
        </button>
      ) : (
        <>
          <textarea
            ref={areaRef}
            className="notes-area scroll"
            value={current.body}
            aria-label="Note"
            placeholder="Write something…"
            onChange={(e) => edit(current.id, e.target.value)}
          />
          {notes.length > 1 && (
            <div className="notes-dots" role="tablist" aria-label="Notes">
              {notes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  role="tab"
                  aria-selected={n.id === current.id}
                  aria-label={n.body.slice(0, 24) || 'Empty note'}
                  className={`notes-dot${n.id === current.id ? ' is-active' : ''}`}
                  onClick={() => setActiveId(n.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </Widget>
  );
}
