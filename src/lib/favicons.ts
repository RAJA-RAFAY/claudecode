/* ------------------------------------------------------------------------
   Site icons, fetched from each site itself.

   A tile looks like a placeholder when it shows a letter, so GlassOS asks the
   site for its own icon. The request goes to that site and nowhere else: there
   is no third-party icon service in the loop, which is the thing worth avoiding,
   because such a service receives the whole list of sites a person has pinned.

   Probing uses `new Image()` rather than fetch. An image is a subresource, so
   it needs no host permission and no CORS header, and the browser's own HTTP
   cache then holds the bytes. Each host is probed once and the winner is
   remembered, so a new tab costs nothing after the first time.
   ------------------------------------------------------------------------ */

import { load, save } from './storage';

const KEY = 'iconCache';
const HIT_TTL = 30 * 24 * 60 * 60 * 1000;
const MISS_TTL = 3 * 24 * 60 * 60 * 1000;

/** The smallest image we are willing to call an icon rather than a tracker. */
const MIN_PX = 16;

interface Entry {
  /** The winning URL, or null when every candidate failed. */
  url: string | null;
  /** Natural width, used to prefer a sharper icon found later. */
  px: number;
  at: number;
}

type Cache = Record<string, Entry>;

let cache: Cache | null = null;
let loading: Promise<Cache> | null = null;

async function cached(): Promise<Cache> {
  if (cache) return cache;
  if (!loading) loading = load<Cache>(KEY, {}).then((c) => (cache = c ?? {}));
  return loading;
}

let flushTimer: ReturnType<typeof setTimeout> | undefined;
function flush() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    if (cache) void save(KEY, cache);
  }, 400);
}

/**
 * Candidate URLs for a host, sharpest first.
 *
 * `apple-touch-icon.png` is the prize: it is a convention almost every serious
 * site follows and it is 180px, so it stays crisp on a retina display at tile
 * size. `favicon.ico` is the floor, often 16px and soft, but it is nearly
 * universal.
 */
function candidates(host: string): string[] {
  const bare = host.replace(/^www\./, '');
  const hosts = bare === host ? [host] : [host, bare];
  const paths = [
    '/apple-touch-icon.png',
    '/apple-touch-icon-precomposed.png',
    '/favicon.svg',
    '/favicon.ico',
  ];
  const out: string[] = [];
  for (const h of hosts) for (const p of paths) out.push(`https://${h}${p}`);
  return out;
}

/** Loads one URL and reports its natural width, or 0 if it is not an image. */
function probe(url: string, timeout = 6000): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (px: number) => {
      if (settled) return;
      settled = true;
      img.onload = img.onerror = null;
      img.src = '';
      resolve(px);
    };
    const timer = setTimeout(() => done(0), timeout);
    img.onload = () => {
      clearTimeout(timer);
      // An SVG can report 0 and still be perfectly good at any size.
      const px = img.naturalWidth || (url.endsWith('.svg') ? 180 : 0);
      done(px >= MIN_PX ? px : 0);
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(0);
    };
    img.src = url;
  });
}

const inflight = new Map<string, Promise<Entry>>();

/**
 * The best icon URL this site offers, or null.
 *
 * Candidates are tried in order and the first that loads wins; the search stops
 * early on anything 64px or larger, because that is already sharp enough for a
 * tile and continuing would only cost the site another request.
 */
export async function siteIcon(host: string): Promise<string | null> {
  if (!host) return null;
  const c = await cached();
  const hit = c[host];
  const age = hit ? Date.now() - hit.at : Infinity;
  if (hit && age < (hit.url ? HIT_TTL : MISS_TTL)) return hit.url;

  const existing = inflight.get(host);
  if (existing) return (await existing).url;

  const run = (async (): Promise<Entry> => {
    let best: Entry = { url: null, px: 0, at: Date.now() };
    for (const url of candidates(host)) {
      const px = await probe(url);
      if (px > best.px) best = { url, px, at: Date.now() };
      if (best.px >= 64) break;
    }
    const store = await cached();
    store[host] = best;
    flush();
    return best;
  })();

  inflight.set(host, run);
  try {
    return (await run).url;
  } finally {
    inflight.delete(host);
  }
}

/** Forgets every remembered icon, so the next render probes again. */
export async function clearIconCache(): Promise<void> {
  cache = {};
  loading = null;
  await save(KEY, {});
}

/** How many hosts are remembered, for the Privacy pane's description. */
export async function iconCacheSize(): Promise<number> {
  return Object.keys(await cached()).length;
}
