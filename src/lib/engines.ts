import type { SearchEngine } from './types';

/**
 * Search engines. The suggestion endpoints are the public OpenSearch JSON
 * feeds; they are only ever called when the user has turned suggestions on,
 * and the request carries nothing but the typed query.
 */
export const ENGINES: SearchEngine[] = [
  {
    id: 'google',
    name: 'Google',
    template: 'https://www.google.com/search?q=%s',
    host: 'google.com',
    suggest: 'https://suggestqueries.google.com/complete/search?client=firefox&q=%s',
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    template: 'https://duckduckgo.com/?q=%s',
    host: 'duckduckgo.com',
    suggest: 'https://duckduckgo.com/ac/?q=%s&type=list',
  },
  {
    id: 'bing',
    name: 'Bing',
    template: 'https://www.bing.com/search?q=%s',
    host: 'bing.com',
    suggest: 'https://api.bing.com/osjson.aspx?query=%s',
  },
  {
    id: 'brave',
    name: 'Brave Search',
    template: 'https://search.brave.com/search?q=%s',
    host: 'search.brave.com',
  },
  {
    id: 'ecosia',
    name: 'Ecosia',
    template: 'https://www.ecosia.org/search?q=%s',
    host: 'ecosia.org',
  },
  {
    id: 'startpage',
    name: 'Startpage',
    template: 'https://www.startpage.com/sp/search?query=%s',
    host: 'startpage.com',
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    template: 'https://en.wikipedia.org/w/index.php?search=%s',
    host: 'wikipedia.org',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    template: 'https://www.youtube.com/results?search_query=%s',
    host: 'youtube.com',
  },
];

export const engineById = (id: string): SearchEngine =>
  ENGINES.find((e) => e.id === id) ?? ENGINES[0];

/** Builds the destination for a query, treating bare URLs as navigations. */
export function resolveQuery(raw: string, engine: SearchEngine): string {
  const q = raw.trim();
  if (!q) return '';
  // Already a full URL.
  if (/^(https?|file|chrome|about|edge|brave):\/\//i.test(q)) return q;
  // Looks like a hostname: "example.com", "sub.example.co.uk/path", "localhost:3000".
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(q) && !q.includes(' ')) return `https://${q}`;
  if (/^localhost(:\d+)?(\/\S*)?$/.test(q)) return `http://${q}`;
  return engine.template.replace('%s', encodeURIComponent(q));
}
