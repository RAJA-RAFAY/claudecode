import { useState } from 'react';
import { faviconUrl, hostOf, hueOf } from '@/lib/browser';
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
 * Chromium can hand back the favicon it already has cached, which keeps the
 * lookup entirely local. Where that is unavailable (Firefox, or before the
 * optional `favicon` permission is granted), GlassOS draws a tinted monogram
 * instead of calling out to a third-party favicon service, because doing that
 * would hand a list of the user's sites to someone else's server.
 */
export function SiteTile({ url, title, size = 44, radius }: Props) {
  const { settings } = useSettings();
  const src = faviconUrl(url, settings.grants.favicon, size >= 32 ? 64 : 32);
  const [failed, setFailed] = useState(false);
  const host = hostOf(url);
  const letter = (title?.trim() || host).replace(/^(www\.)?/, '').charAt(0).toUpperCase();
  const hue = hueOf(host);
  const r = radius ?? Math.round(size * 0.28);

  if (src && !failed) {
    return (
      <span
        className="tile"
        style={{ inlineSize: size, blockSize: size, borderRadius: r }}
        aria-hidden="true"
      >
        <img
          src={src}
          alt=""
          width={Math.round(size * 0.58)}
          height={Math.round(size * 0.58)}
          loading="lazy"
          onError={() => setFailed(true)}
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
        background: `linear-gradient(160deg,
          hsl(${hue} 72% 62%) 0%,
          hsl(${(hue + 38) % 360} 66% 48%) 100%)`,
      }}
    >
      {letter}
    </span>
  );
}
