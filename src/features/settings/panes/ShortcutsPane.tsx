import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowDown, ArrowUp, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Switch } from '@/ui/Switch';
import { SiteTile } from '@/ui/SiteTile';
import { ShortcutDialog } from '@/features/shortcuts/ShortcutDialog';
import { DEFAULT_SHORTCUTS } from '@/store/defaults';
import { hostOf } from '@/lib/browser';
import { uid } from '@/lib/hooks';
import type { Shortcut } from '@/lib/types';

export function ShortcutsPane() {
  const { settings, update } = useSettings();
  const [editing, setEditing] = useState<Shortcut | 'new' | null>(null);
  const list = settings.shortcuts;

  const move = (i: number, dir: -1 | 1) => {
    const to = i + dir;
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    const [m] = next.splice(i, 1);
    next.splice(to, 0, m);
    update({ shortcuts: next });
  };

  return (
    <>
      <Group title="On the new tab">
        <Row title="Show shortcuts" sub="The grid of tiles under the search field.">
          <Switch
            checked={settings.shortcutsVisible}
            onChange={(v) => update({ shortcutsVisible: v })}
            label="Show shortcuts"
          />
        </Row>
      </Group>

      <Group title={`Shortcuts (${list.length})`}>
        {list.map((s, i) => (
          <div className="row" key={s.id}>
            <SiteTile url={s.url} title={s.title} size={28} radius={8} />
            <div className="row-label">
              <div className="row-title">{s.title}</div>
              <div className="row-sub truncate">{hostOf(s.url)}</div>
            </div>
            <div className="widgets-controls">
              <button type="button" className="iconbtn iconbtn--xs" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp size={14} />
              </button>
              <button type="button" className="iconbtn iconbtn--xs" aria-label={`Move ${s.title} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown size={14} />
              </button>
              <button type="button" className="iconbtn iconbtn--xs" aria-label={`Edit ${s.title}`} onClick={() => setEditing(s)}>
                <Pencil size={13} />
              </button>
              <button
                type="button"
                className="iconbtn iconbtn--xs"
                aria-label={`Remove ${s.title}`}
                onClick={() => update({ shortcuts: list.filter((x) => x.id !== s.id) })}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
        {!list.length && <div className="row row-sub">No shortcuts yet.</div>}
      </Group>

      <div className="st-actions">
        <button type="button" className="btn" onClick={() => setEditing('new')}>
          <Plus size={14} /> Add shortcut
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => update({ shortcuts: DEFAULT_SHORTCUTS })}
        >
          <RotateCcw size={14} /> Restore defaults
        </button>
      </div>

      <AnimatePresence>
        {editing && (
          <ShortcutDialog
            initial={editing === 'new' ? { id: uid(), title: '', url: '' } : editing}
            isNew={editing === 'new'}
            onCancel={() => setEditing(null)}
            onSave={(s) => {
              update({
                shortcuts: list.some((i) => i.id === s.id)
                  ? list.map((i) => (i.id === s.id ? s : i))
                  : [...list, s],
              });
              setEditing(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
