import { useEffect, useState } from 'react';
import { faviconUrl, hostOf, hueOf } from '@/lib/browser';
import { siteIcon } from '@/lib/favicons';
import { useSettings } from '@/store/settings';

interface Props {
  url: string;
  title?: string;
  size?: number;
  radius?: number;
}

/**
 * A site's icon.
 *
 * Three sources, tried in order of how real the result looks:
 *
 *  1. The site's own icon, usually its 180px `apple-touch-icon`, which is what
 *     makes a tile read as the site rather than as a letter. Opt-out in
 *     Settings, Privacy.
 *  2. The favicon the browser already has cached, behind the optional
 *     `favicon` permission. Local, but often only 16px.
 *  3. A tinted monogram, drawn here.
 *
 * No third-party icon service is ever used. Such a service would receive the
 * whole list of sites a person has pinned, which is precisely the thing worth
 * not doing.
 */
export function SiteTile({ url, title, size = 44, radius }: Props) {
  const { settings, ready } = useSettings();
  const host = hostOf(url);
  const cachedSrc = faviconUrl(url, settings.grants.favicon, size >= 32 ? 64 : 32);

  const [remote, setRemote] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => {
    setRemote(null);
    setFailed(false);
    setLoaded(false);
    setFull(false);
    // Wait for stored settings. Until they arrive the defaults are in force,
    // and acting on those would fire a request for every tile before a user
    // who switched this off has had any say in it.
    if (!ready || !settings.siteIconsFromSite || !host) return;

    // Cancellation is per-effect, not per-component. A tile is reused when the
    // list is reordered or edited, so a probe started for the previous host can
    // still be in flight; without this it resolves into the new host's tile and
    // shows the wrong site's icon.
    let current = true;
    void siteIcon(host).then((found) => {
      if (current && found) setRemote(found);
    });
    return () => {
      current = false;
    };
  }, [host, ready, settings.siteIconsFromSite]);

  const src = failed ? cachedSrc : (remote ?? cachedSrc);
  const letter = (title?.trim() || host).replace(/^(www\.)?/, '').charAt(0).toUpperCase();
  const hue = hueOf(host);
  const r = radius ?? Math.round(size * 0.28);
  const pad = Math.round(size * 0.62);

  if (src) {
    return (
      <span
        className="tile tile--icon"
        style={{ inlineSize: size, blockSize: size, borderRadius: r }}
        aria-hidden="true"
      >
        {/* The monogram sits underneath, so a slow or missing icon never
            leaves a blank square: the letter simply fades out behind it. */}
        <span
          className="tile-under"
          style={{
            fontSize: Math.round(size * 0.42),
            background: monogram(hue),
            opacity: loaded ? 0 : 1,
          }}
        >
          {letter}
        </span>
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className={`${loaded ? 'is-in' : ''} ${full ? 'is-full' : ''}`}
          style={full ? undefined : { inlineSize: pad, blockSize: pad }}
          onLoad={(e) => {
            // A large icon is a full-bleed app icon and should fill the tile,
            // the way a real app icon does. A 16px favicon is a glyph and
            // should sit small and centred, or it turns to mush.
            const px = e.currentTarget.naturalWidth;
            setFull(px >= 64);
            setLoaded(true);
          }}
          onError={() => {
            setLoaded(false);
            setFailed(true);
          }}
        />
      </span>
    );
  }

  return (
    <span
      className="tile tile--mono"
      aria-hidden="true"
      style={{
        inlineSize: size,
        blockSize: size,
        borderRadius: r,
        fontSize: Math.round(size * 0.42),
        background: monogram(hue),
      }}
    >
      {letter}
    </span>
  );
}

const monogram = (hue: number) =>
  `linear-gradient(160deg,
     hsl(${hue} 72% 62%) 0%,
     hsl(${(hue + 38) % 360} 66% 48%) 100%)`;
