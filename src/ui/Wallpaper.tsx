import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSettings } from '@/store/settings';
import { wallpaperById } from '@/lib/wallpapers';
import { blobs } from '@/lib/storage';
import './wallpaper.css';

/**
 * The backdrop everything else floats over.
 *
 * Three stacked layers: the wallpaper itself, an optional blur/dim treatment
 * that keeps glass readable over busy images, and a very slow ambient drift
 * that gives the glass something to refract. The drift is pure transform on a
 * composited layer, so it costs nothing on the main thread, and it stops dead
 * when motion is reduced.
 */
export function Wallpaper() {
  const { settings, effectiveMotion } = useSettings();
  const { wallpaper, wallpaperDim, wallpaperBlur } = settings;
  const [customUrl, setCustomUrl] = useState<string | null>(null);

  useEffect(() => {
    if (wallpaper.kind !== 'custom') {
      setCustomUrl(null);
      return;
    }
    let url: string | null = null;
    let alive = true;
    void blobs
      .get(wallpaper.id)
      .then((blob) => {
        if (!alive || !blob) return;
        url = URL.createObjectURL(blob);
        setCustomUrl(url);
      })
      .catch(() => setCustomUrl(null));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [wallpaper.kind, wallpaper.id]);

  const preset = wallpaperById(wallpaper.id);
  const background =
    wallpaper.kind === 'custom' && customUrl
      ? `#101216 center / cover no-repeat url("${customUrl}")`
      : preset.css;

  const drift = effectiveMotion === 'full';

  return (
    <div className="wp" aria-hidden="true">
      {/* A real crossfade: the outgoing wallpaper is held in the tree until the
          incoming one has faded up over it. Swapping the element outright left
          a blink of bare page between the two. */}
      <AnimatePresence initial={false}>
        <motion.div
          key={wallpaper.kind === 'custom' ? customUrl ?? 'custom' : wallpaper.id}
          className="wp-layer"
          style={{ background, filter: wallpaperBlur ? `blur(${wallpaperBlur}px)` : undefined }}
          initial={{ opacity: 0, scale: 1.045 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
            scale: { duration: 1.1, ease: [0.22, 1, 0.36, 1] },
          }}
        />
      </AnimatePresence>
      {drift && (
        <motion.div
          className="wp-drift"
          animate={{ x: ['-1.5%', '1.5%', '-1.5%'], y: ['1%', '-1%', '1%'] }}
          transition={{ duration: 46, ease: 'easeInOut', repeat: Infinity }}
        />
      )}
      <div className="wp-dim" style={{ opacity: wallpaperDim }} />
      <div className="wp-vignette" />
    </div>
  );
}
