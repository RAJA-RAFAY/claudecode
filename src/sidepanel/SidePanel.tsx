import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  BookMarked, Bookmark, Check, Clock3, FileText, Plus, Search, Star, Trash2, TrendingUp,
} from 'lucide-react';
import { useSettings } from '@/store/settings';
import { useNotes, useReadingList } from '@/store/collections';
import { PermissionGate } from '@/features/widgets/PermissionGate';
import { SiteTile } from '@/ui/SiteTile';
import { Wallpaper } from '@/ui/Wallpaper';
import {
  api, getRecentBookmarks, getTopSites, hostOf, openUrl, searchHistory, type LinkItem,
} from '@/lib/browser';
import { useAsync, useDebounced } from '@/lib/hooks';
import { springControl, easeFade } from '@/lib/motion';
import './sidepanel.css';

type TabId = 'bookmarks' | 'reading' | 'notes' | 'history' | 'top';

const TABS: Array<{ id: TabId; label: string; Icon: typeof Bookmark }> = [
  { id: 'bookmarks', label: 'Bookmarks', Icon: Bookmark },
  { id: 'reading', label: 'Reading', Icon: BookMarked },
  { id: 'notes', label: 'Notes', Icon: FileText },
  { id: 'history', label: 'History', Icon: Clock3 },
  { id: 'top', label: 'Top', Icon: TrendingUp },
];

/** The macOS-style side panel: five small tools in one column. */
export function SidePanel() {
  const { ready } = useSettings();
  const [tab, setTab] = useState<TabId>('bookmarks');

  return (
    <>
      <Wallpaper />
      <motion.div
        className="sp"
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={easeFade}
      >
        <header className="sp-head">
          <LayoutGroup id="sp-tabs">
            <nav className="sp-tabs" role="tablist" aria-label="Side panel sections">
              {TABS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  aria-label={label}
                  className={`sp-tab${tab === id ? ' is-active' : ''}`}
                  onClick={() => setTab(id)}
                >
                  {tab === id && (
                    <motion.span layoutId="sp-thumb" className="sp-tab-thumb" transition={springControl} />
                  )}
                  <Icon size={15} strokeWidth={2.1} aria-hidden="true" />
                  <span className="sp-tab-label">{label}</span>
                </button>
              ))}
            </nav>
          </LayoutGroup>
        </header>

        <div className="sp-body scroll" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={easeFade}
            >
              {tab === 'bookmarks' && <BookmarksTab />}
              {tab === 'reading' && <ReadingTab />}
              {tab === 'notes' && <NotesTab />}
              {tab === 'history' && <HistoryTab />}
              {tab === 'top' && <TopTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </>
  );
}

function LinkList({ items, empty }: { items: LinkItem[]; empty: string }) {
  if (!items.length) return <p className="sp-empty">{empty}</p>;
  return (
    <ul className="sp-list">
      {items.map((i) => (
        <li key={`${i.url}-${i.id ?? ''}`}>
          <a
            className="sp-row"
            href={i.url}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              openUrl(i.url, true);
            }}
          >
            <SiteTile url={i.url} title={i.title} size={28} radius={8} />
            <span className="sp-row-text">
              <span className="sp-row-title truncate">{i.title}</span>
              <span className="sp-row-host truncate">{hostOf(i.url)}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function BookmarksTab() {
  const [q, setQ] = useState('');
  const { data } = useAsync<LinkItem[]>(() => getRecentBookmarks(60), [], []);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle
      ? data.filter((b) => `${b.title} ${b.url}`.toLowerCase().includes(needle))
      : data;
  }, [data, q]);

  return (
    <PermissionGate
      permission="bookmarks"
      explain="Show your bookmarks in the side panel. They are read in the browser and never leave it."
    >
      <label className="field sp-search">
        <Search size={13} aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter bookmarks" aria-label="Filter bookmarks" />
      </label>
      <LinkList items={filtered} empty={q ? 'No matches.' : 'No bookmarks yet.'} />
    </PermissionGate>
  );
}

function HistoryTab() {
  const [q, setQ] = useState('');
  const debounced = useDebounced(q, 200);
  const { data } = useAsync<LinkItem[]>(() => searchHistory(debounced, 40), [debounced], []);
  return (
    <PermissionGate
      permission="history"
      explain="Search the pages you have visited. The search runs in the browser; nothing is sent anywhere."
    >
      <label className="field sp-search">
        <Search size={13} aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search history" aria-label="Search history" />
      </label>
      <LinkList items={data} empty="Nothing found." />
    </PermissionGate>
  );
}

function TopTab() {
  const { data } = useAsync<LinkItem[]>(() => getTopSites(24), [], []);
  return (
    <PermissionGate
      permission="topSites"
      explain="Show the sites you visit most. The list is read in the browser and never leaves it."
    >
      <LinkList items={data} empty="No sites yet." />
    </PermissionGate>
  );
}

function ReadingTab() {
  const { items, add, toggle, remove } = useReadingList();
  const [current, setCurrent] = useState<{ title: string; url: string } | null>(null);

  // Offer the active tab so "save this page" is one click.
  useEffect(() => {
    if (!api?.tabs?.query) return;
    void api.tabs
      .query({ active: true, currentWindow: true })
      .then(([t]) => {
        if (t?.url && /^https?:/.test(t.url)) setCurrent({ title: t.title || hostOf(t.url), url: t.url });
      })
      .catch(() => undefined);
  }, []);

  const saved = current ? items.some((i) => i.url === current.url) : false;

  return (
    <>
      {current && (
        <button
          type="button"
          className="btn btn--wide sp-save"
          disabled={saved}
          onClick={() => add(current.title, current.url)}
        >
          {saved ? <Check size={14} /> : <Plus size={14} />}
          <span className="truncate">{saved ? 'Already saved' : `Save “${current.title}”`}</span>
        </button>
      )}
      {!items.length && <p className="sp-empty">Nothing saved yet.</p>}
      <ul className="sp-list">
        {items.map((i) => (
          <li key={i.id} className="sp-reading">
            <button
              type="button"
              className={`rm-box${i.done ? ' is-done' : ''}`}
              role="checkbox"
              aria-checked={i.done}
              aria-label={`Mark ${i.title} as read`}
              onClick={() => toggle(i.id)}
            >
              {i.done && <Check size={11} strokeWidth={3.4} />}
            </button>
            <a
              className="sp-row sp-row--flush"
              href={i.url}
              onClick={(e) => {
                e.preventDefault();
                openUrl(i.url, true);
              }}
            >
              <span className="sp-row-text">
                <span className={`sp-row-title truncate${i.done ? ' is-done' : ''}`}>{i.title}</span>
                <span className="sp-row-host truncate">{hostOf(i.url)}</span>
              </span>
            </a>
            <button type="button" className="iconbtn iconbtn--xs" aria-label={`Remove ${i.title}`} onClick={() => remove(i.id)}>
              <Trash2 size={13} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function NotesTab() {
  const { notes, add, edit, remove } = useNotes();
  return (
    <>
      <button type="button" className="btn btn--wide sp-save" onClick={() => add('')}>
        <Plus size={14} /> New note
      </button>
      {!notes.length && <p className="sp-empty">No notes yet.</p>}
      <ul className="sp-notes">
        {notes.map((n) => (
          <li key={n.id} className="sp-note glass glass--subtle">
            <textarea
              value={n.body}
              placeholder="Write something…"
              aria-label="Note"
              onChange={(e) => edit(n.id, e.target.value)}
            />
            <div className="sp-note-foot">
              <span className="t-caption">
                {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(n.updatedAt)}
              </span>
              <button type="button" className="iconbtn iconbtn--xs" aria-label="Delete note" onClick={() => remove(n.id)}>
                <Trash2 size={13} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="sp-hint">
        <Star size={11} aria-hidden="true" /> Notes are shared with the Notes widget on the new tab.
      </p>
    </>
  );
}
