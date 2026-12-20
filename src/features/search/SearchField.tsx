import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Clock3, Search as SearchIcon, Sparkles, X } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { ENGINES, engineById, resolveQuery } from '@/lib/engines';
import { SiteTile } from '@/ui/SiteTile';
import { Popover } from '@/ui/Popover';
import { hostOf, openUrl, searchHistory, type LinkItem } from '@/lib/browser';
import { useDebounced } from '@/lib/hooks';
import { springPopover } from '@/lib/motion';
import { fetchSuggestions, hasSuggestPermission, requestSuggestPermission } from './suggest';
import './search.css';

type Row =
  | { kind: 'navigate'; label: string; url: string }
  | { kind: 'suggestion'; label: string }
  | { kind: 'history'; label: string; url: string }
  | { kind: 'search'; label: string };

/**
 * The floating search field.
 *
 * This deliberately does not touch the browser's own address bar. An
 * extension cannot, and should not try to. It is a destination field on the
 * new tab, with its own engine picker, suggestions and history completion.
 */
export function SearchField() {
  const { settings, update } = useSettings();
  const engine = engineById(settings.search.engineId);

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [picker, setPicker] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [history, setHistory] = useState<LinkItem[]>([]);
  const [canSuggest, setCanSuggest] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounced = useDebounced(query, 140);
  const listId = 'gos-search-list';

  /* Keyboard shortcuts: ⌘K / Ctrl-K and "/" focus the field from anywhere. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typingElsewhere =
        document.activeElement instanceof HTMLElement &&
        /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typingElsewhere)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* Whether this engine's suggestion host has been granted. */
  useEffect(() => {
    if (!settings.search.suggestions) {
      setCanSuggest(false);
      return;
    }
    void hasSuggestPermission(engine).then(setCanSuggest);
  }, [engine, settings.search.suggestions]);

  /* Remote suggestions. */
  useEffect(() => {
    if (!canSuggest || !debounced.trim() || !focused) {
      setSuggestions([]);
      return;
    }
    const ac = new AbortController();
    fetchSuggestions(engine, debounced, ac.signal)
      .then(setSuggestions)
      .catch(() => setSuggestions([]));
    return () => ac.abort();
  }, [debounced, engine, canSuggest, focused]);

  /* Local history completion. */
  useEffect(() => {
    if (!settings.search.historyInline || !settings.grants.history || !debounced.trim() || !focused) {
      setHistory([]);
      return;
    }
    let alive = true;
    void searchHistory(debounced, 4).then((h) => alive && setHistory(h));
    return () => {
      alive = false;
    };
  }, [debounced, settings.search.historyInline, settings.grants.history, focused]);

  const rows = useMemo<Row[]>(() => {
    const q = query.trim();
    if (!q) return [];
    const out: Row[] = [];
    const target = resolveQuery(q, engine);
    const isNav = !target.startsWith(engine.template.split('?')[0]);
    if (isNav) out.push({ kind: 'navigate', label: hostOf(target), url: target });
    out.push({ kind: 'search', label: q });
    for (const s of suggestions) {
      if (s.toLowerCase() !== q.toLowerCase()) out.push({ kind: 'suggestion', label: s });
    }
    for (const h of history) out.push({ kind: 'history', label: h.title, url: h.url });
    return out.slice(0, 9);
  }, [query, suggestions, history, engine]);

  const open = focused && rows.length > 0;

  useEffect(() => setCursor(-1), [query]);

  const go = useCallback(
    (row?: Row) => {
      const r = row ?? rows[cursor] ?? rows[0];
      if (!r && !query.trim()) return;
      if (r && (r.kind === 'navigate' || r.kind === 'history')) {
        openUrl(r.url);
        return;
      }
      const text = r && r.kind === 'suggestion' ? r.label : query;
      const url = resolveQuery(text, engine);
      if (url) openUrl(url);
    },
    [rows, cursor, query, engine],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => (rows.length ? (c + 1) % rows.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => (rows.length ? (c <= 0 ? rows.length - 1 : c - 1) : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go();
    } else if (e.key === 'Escape') {
      if (query) setQuery('');
      else inputRef.current?.blur();
    } else if (e.key === 'Tab' && cursor >= 0 && rows[cursor]?.kind === 'suggestion') {
      e.preventDefault();
      setQuery(rows[cursor].label);
    }
  };

  const enableSuggestions = async () => {
    const ok = await requestSuggestPermission(engine);
    setCanSuggest(ok);
    if (ok) update({ search: { ...settings.search, suggestions: true } });
  };

  return (
    <div className="search">
      <motion.div
        className={`search-field glass glass--primary${focused ? ' is-focused' : ''}`}
        animate={{ scale: focused ? 1.012 : 1 }}
        transition={springPopover}
      >
        <button
          type="button"
          className="search-engine"
          aria-label={`Search engine: ${engine.name}. Change`}
          aria-haspopup="menu"
          aria-expanded={picker}
          onClick={() => setPicker((p) => !p)}
        >
          <SiteTile url={`https://${engine.host}`} title={engine.name} size={22} radius={6} />
        </button>

        <SearchIcon size={17} className="search-glyph" aria-hidden="true" strokeWidth={2.2} />

        <input
          ref={inputRef}
          className="search-input"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={cursor >= 0 ? `${listId}-${cursor}` : undefined}
          aria-label={`Search with ${engine.name}`}
          placeholder={`Search ${engine.name} or enter address`}
          spellCheck={false}
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          // A blur that lands inside the dropdown must not close it.
          onBlur={(e) => {
            if (!e.currentTarget.closest('.search')?.contains(e.relatedTarget as Node))
              setTimeout(() => setFocused(false), 90);
          }}
          onKeyDown={onKeyDown}
        />

        {query ? (
          <button type="button" className="search-clear" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus(); }}>
            <X size={13} strokeWidth={2.6} />
          </button>
        ) : (
          <kbd className="search-kbd" aria-hidden="true">
            {navigator.platform.toLowerCase().includes('mac') ? '⌘K' : 'Ctrl K'}
          </kbd>
        )}

        <Popover open={picker} onClose={() => setPicker(false)} className="menu" label="Search engines">
          <div className="menu-label">Search with</div>
          {ENGINES.map((e) => (
            <button
              key={e.id}
              type="button"
              role="menuitemradio"
              aria-checked={e.id === engine.id}
              className="menu-item"
              onClick={() => {
                update({ search: { ...settings.search, engineId: e.id } });
                setPicker(false);
                inputRef.current?.focus();
              }}
            >
              <SiteTile url={`https://${e.host}`} title={e.name} size={16} radius={4} />
              {e.name}
              {e.id === engine.id && <Check size={13} className="menu-item-trail" />}
            </button>
          ))}
        </Popover>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            aria-label="Search suggestions"
            className="search-results glass glass--secondary"
            initial={{ opacity: 0, y: -8, scale: 0.98, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, scale: 0.985, transition: { duration: 0.13 } }}
            transition={springPopover}
          >
            {rows.map((r, i) => (
              <li key={`${r.kind}-${r.label}-${i}`} role="none">
                <button
                  type="button"
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === cursor}
                  data-highlighted={i === cursor}
                  className="search-row"
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => go(r)}
                >
                  <span className="search-row-icon">
                    {r.kind === 'navigate' && <ArrowUpRight size={15} strokeWidth={2.4} />}
                    {r.kind === 'search' && <SearchIcon size={14} strokeWidth={2.4} />}
                    {r.kind === 'suggestion' && <Sparkles size={14} strokeWidth={2.2} />}
                    {r.kind === 'history' && <Clock3 size={14} strokeWidth={2.2} />}
                  </span>
                  <span className="search-row-label truncate">{r.label}</span>
                  <span className="search-row-kind">
                    {r.kind === 'navigate' && 'Open'}
                    {r.kind === 'search' && `Search ${engine.name}`}
                    {r.kind === 'history' && hostOf(r.url)}
                  </span>
                </button>
              </li>
            ))}
            {settings.search.suggestions && !canSuggest && engine.suggest && (
              <li className="search-hint" role="none">
                <span>Live suggestions need access to {hostOf(engine.suggest)}</span>
                <button type="button" className="btn btn--sm" onMouseDown={(e) => e.preventDefault()} onClick={enableSuggestions}>
                  Allow
                </button>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
