/* =============================================================================
   User collections: notes, reminders, reading list.
   Each is a plain array in extension storage, kept in step across every
   GlassOS surface through the same change listener the settings store uses.
   ========================================================================== */
import { useCallback, useEffect, useRef, useState } from 'react';
import { load, save, watch } from '@/lib/storage';
import type { Note, ReadingItem, Reminder } from '@/lib/types';
import { uid } from '@/lib/hooks';

function useStoredList<T>(key: string, initial: T[]) {
  const [items, setItems] = useState<T[]>(initial);
  const [ready, setReady] = useState(false);
  const latest = useRef(items);
  const pending = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    void load<T[]>(key, initial).then((v) => {
      if (!alive) return;
      latest.current = v;
      setItems(v);
      setReady(true);
    });
    return () => {
      alive = false;
    };
    // `initial` is a fresh literal at every call site, so depending on it
    // would re-run this effect forever. The key alone identifies the list.
  }, [key]);

  useEffect(
    () =>
      watch(key, (v) => {
        if (!Array.isArray(v)) return;
        if (JSON.stringify(v) === JSON.stringify(latest.current)) return;
        latest.current = v as T[];
        setItems(v as T[]);
      }),
    [key],
  );

  const commit = useCallback(
    (next: T[]) => {
      latest.current = next;
      setItems(next);
      if (pending.current) window.clearTimeout(pending.current);
      // Typing in a note should not write on every keystroke.
      pending.current = window.setTimeout(() => void save(key, latest.current), 300);
    },
    [key],
  );

  const mutate = useCallback(
    (fn: (prev: T[]) => T[]) => commit(fn(latest.current)),
    [commit],
  );

  return { items, ready, mutate };
}

export function useNotes() {
  const { items, ready, mutate } = useStoredList<Note>('notes', []);
  return {
    notes: items,
    ready,
    add: (body = '') => {
      const note: Note = { id: uid(), body, updatedAt: Date.now() };
      mutate((p) => [note, ...p]);
      return note.id;
    },
    edit: (id: string, body: string) =>
      mutate((p) => p.map((n) => (n.id === id ? { ...n, body, updatedAt: Date.now() } : n))),
    remove: (id: string) => mutate((p) => p.filter((n) => n.id !== id)),
  };
}

export function useReminders() {
  const { items, ready, mutate } = useStoredList<Reminder>('reminders', []);
  return {
    reminders: items,
    ready,
    add: (text: string) =>
      text.trim() && mutate((p) => [...p, { id: uid(), text: text.trim(), done: false }]),
    toggle: (id: string) =>
      mutate((p) => p.map((r) => (r.id === id ? { ...r, done: !r.done } : r))),
    remove: (id: string) => mutate((p) => p.filter((r) => r.id !== id)),
    clearDone: () => mutate((p) => p.filter((r) => !r.done)),
  };
}

export function useReadingList() {
  const { items, ready, mutate } = useStoredList<ReadingItem>('readingList', []);
  return {
    items,
    ready,
    add: (title: string, url: string) =>
      mutate((p) =>
        p.some((i) => i.url === url)
          ? p
          : [{ id: uid(), title, url, addedAt: Date.now(), done: false }, ...p],
      ),
    toggle: (id: string) =>
      mutate((p) => p.map((i) => (i.id === id ? { ...i, done: !i.done } : i))),
    remove: (id: string) => mutate((p) => p.filter((i) => i.id !== id)),
  };
}
