import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { SiteTile } from '@/ui/SiteTile';
import { Popover } from '@/ui/Popover';
import { hostOf, openUrl } from '@/lib/browser';
import { uid } from '@/lib/hooks';
import { riseIn, stagger } from '@/lib/motion';
import type { Shortcut } from '@/lib/types';
import { ShortcutDialog } from './ShortcutDialog';
import './shortcuts.css';

/**
 * The shortcut grid.
 *
 * Tiles can be rearranged by dragging, or with Alt+Arrow for anyone who is not
 * using a pointer. A right-click opens the same edit/remove menu the ⋯ button
 * does, matching how a macOS icon grid behaves.
 */
export function Shortcuts() {
  const { settings, update } = useSettings();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [editing, setEditing] = useState<Shortcut | 'new' | null>(null);
  const dragFrom = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  if (!settings.shortcutsVisible) return null;
  const items = settings.shortcuts;

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    update({ shortcuts: next });
  };

  const save = (s: Shortcut) =>
    update({
      shortcuts: items.some((i) => i.id === s.id)
        ? items.map((i) => (i.id === s.id ? s : i))
        : [...items, s],
    });

  const remove = (id: string) => update({ shortcuts: items.filter((i) => i.id !== id) });

  return (
    <>
      <motion.ul
        className="sc-grid"
        variants={stagger(0.035)}
        initial="hidden"
        animate="shown"
        aria-label="Shortcuts"
      >
        {items.map((s, i) => (
          <motion.li
            key={s.id}
            variants={riseIn}
            layout
            className={
              'sc-cell' +
              (dragOver === i ? ' is-over' : '') +
              (dragging === s.id ? ' is-dragging' : '')
            }
            draggable
            onDragStart={(e) => {
              dragFrom.current = i;
              setDragging(s.id);
              (e as unknown as DragEvent).dataTransfer?.setData('text/plain', s.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(i);
            }}
            onDragLeave={() => setDragOver((v) => (v === i ? null : v))}
            onDrop={(e) => {
              e.preventDefault();
              if (dragFrom.current !== null) move(dragFrom.current, i);
              dragFrom.current = null;
              setDragOver(null);
              setDragging(null);
            }}
            onDragEnd={() => {
              dragFrom.current = null;
              setDragOver(null);
              setDragging(null);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenuFor(s.id);
            }}
          >
            <a
              className="sc-link glass glass--subtle glass--interactive"
              href={s.url}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.button !== 0) return;
                e.preventDefault();
                openUrl(s.url);
              }}
              onKeyDown={(e) => {
                if (!e.altKey) return;
                if (e.key === 'ArrowRight') { e.preventDefault(); move(i, i + 1); }
                if (e.key === 'ArrowLeft') { e.preventDefault(); move(i, i - 1); }
              }}
              aria-label={`${s.title}, ${hostOf(s.url)}`}
            >
              <SiteTile url={s.url} title={s.title} size={40} />
            </a>
            <span className="sc-title on-media truncate">{s.title}</span>

            <button
              type="button"
              className="sc-more"
              aria-label={`Options for ${s.title}`}
              onClick={() => setMenuFor(s.id)}
            >
              <span aria-hidden="true">···</span>
            </button>

            <Popover
              open={menuFor === s.id}
              onClose={() => setMenuFor(null)}
              className="menu"
              align="center"
              label={`${s.title} options`}
            >
              <button type="button" className="menu-item" onClick={() => { setEditing(s); setMenuFor(null); }}>
                <Pencil size={13} /> Edit…
              </button>
              <button type="button" className="menu-item" data-danger="true" onClick={() => { remove(s.id); setMenuFor(null); }}>
                <Trash2 size={13} /> Remove
              </button>
            </Popover>
          </motion.li>
        ))}

        <motion.li variants={riseIn} layout className="sc-cell">
          <button
            type="button"
            className="sc-link sc-link--add glass glass--subtle glass--interactive"
            onClick={() => setEditing('new')}
            aria-label="Add a shortcut"
          >
            <Plus size={20} strokeWidth={2.2} />
          </button>
          <span className="sc-title on-media truncate">Add</span>
        </motion.li>
      </motion.ul>

      <AnimatePresence>
        {editing && (
          <ShortcutDialog
            initial={editing === 'new' ? { id: uid(), title: '', url: '' } : editing}
            isNew={editing === 'new'}
            onCancel={() => setEditing(null)}
            onSave={(s) => {
              save(s);
              setEditing(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
