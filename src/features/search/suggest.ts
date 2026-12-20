/* =============================================================================
   Search suggestions
   ---------------------------------------------------------------------------
   Suggestion feeds live on the engine's own domain, so a request needs that
   host's permission. GlassOS ships with none and asks only when the user turns
   suggestions on, for the one engine they are using. If they decline, the
   field still completes from local history and never calls out at all.
   ========================================================================== */
import type { SearchEngine } from '@/lib/types';
import { hasPermission, requestPermission } from '@/lib/browser';

export function suggestOrigin(engine: SearchEngine): string | null {
  if (!engine.suggest) return null;
  try {
    return `${new URL(engine.suggest.replace('%s', 'x')).origin}/*`;
  } catch {
    return null;
  }
}

export async function hasSuggestPermission(engine: SearchEngine): Promise<boolean> {
  const origin = suggestOrigin(engine);
  return origin ? hasPermission([origin]) : false;
}

export async function requestSuggestPermission(engine: SearchEngine): Promise<boolean> {
  const origin = suggestOrigin(engine);
  return origin ? requestPermission([origin]) : false;
}

/**
 * Fetches OpenSearch suggestions. Both shapes in the wild are handled: the
 * `[query, [terms]]` array Google and Bing return, and DuckDuckGo's list of
 * `{ phrase }` objects.
 */
export async function fetchSuggestions(
  engine: SearchEngine,
  query: string,
  signal: AbortSignal,
): Promise<string[]> {
  if (!engine.suggest || !query.trim()) return [];
  const url = engine.suggest.replace('%s', encodeURIComponent(query));
  const res = await fetch(url, { signal, credentials: 'omit' });
  if (!res.ok) return [];
  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  if (Array.isArray(data)) {
    const second = (data as unknown[])[1];
    if (Array.isArray(second)) {
      return second
        .map((s) => (typeof s === 'string' ? s : (s as { phrase?: string })?.phrase))
        .filter((s): s is string => Boolean(s))
        .slice(0, 6);
    }
    return (data as Array<{ phrase?: string }>)
      .map((s) => s?.phrase)
      .filter((s): s is string => Boolean(s))
      .slice(0, 6);
  }
  return [];
}
