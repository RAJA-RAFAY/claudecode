import { useEffect, useRef, useState } from 'react';
import { Check, Trash2, Upload } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Slider } from '@/ui/Slider';
import { WALLPAPERS, WALLPAPER_GROUPS } from '@/lib/wallpapers';
import { blobs } from '@/lib/storage';
import { uid } from '@/lib/hooks';

const MAX_BYTES = 8 * 1024 * 1024;

export function WallpaperPane() {
  const { settings, update } = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [customs, setCustoms] = useState<Array<{ key: string; url: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  // Uploaded images live in IndexedDB; object URLs are made here and revoked
  // when the pane unmounts so nothing leaks.
  useEffect(() => {
    let urls: string[] = [];
    let alive = true;
    void blobs
      .keys()
      .then(async (keys) => {
        const entries = await Promise.all(
          keys.map(async (key) => {
            const blob = await blobs.get(key);
            if (!blob) return null;
            const url = URL.createObjectURL(blob);
            urls.push(url);
            return { key, url };
          }),
        );
        if (alive) setCustoms(entries.filter((e): e is { key: string; url: string } => Boolean(e)));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls = [];
    };
  }, []);

  const onUpload = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('That file is not an image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Images must be under 8 MB.');
      return;
    }
    const key = `wp-${uid()}`;
    await blobs.put(key, file);
    setCustoms((c) => [...c, { key, url: URL.createObjectURL(file) }]);
    update({ wallpaper: { kind: 'custom', id: key } });
  };

  const removeCustom = async (key: string) => {
    await blobs.del(key);
    setCustoms((c) => c.filter((x) => x.key !== key));
    if (settings.wallpaper.kind === 'custom' && settings.wallpaper.id === key) {
      update({ wallpaper: { kind: 'preset', id: WALLPAPERS[0].id } });
    }
  };

  return (
    <>
      {WALLPAPER_GROUPS.map((group) => (
        <Group key={group} title={group}>
          <div className="wp-grid">
            {WALLPAPERS.filter((w) => w.group === group).map((w) => {
              const active = settings.wallpaper.kind === 'preset' && settings.wallpaper.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`wp-card${active ? ' is-on' : ''}`}
                  aria-pressed={active}
                  onClick={() => update({ wallpaper: { kind: 'preset', id: w.id } })}
                >
                  <span className="wp-thumb" style={{ background: w.css }}>
                    {active && (
                      <span className="wp-check">
                        <Check size={12} strokeWidth={3.4} />
                      </span>
                    )}
                  </span>
                  <span className="wp-name">{w.name}</span>
                </button>
              );
            })}
          </div>
        </Group>
      ))}

      <Group title="Your images">
        <div className="wp-grid">
          {customs.map((c) => {
            const active = settings.wallpaper.kind === 'custom' && settings.wallpaper.id === c.key;
            return (
              <div key={c.key} className={`wp-card${active ? ' is-on' : ''}`}>
                <button
                  type="button"
                  className="wp-card-hit"
                  aria-pressed={active}
                  aria-label="Use this image"
                  onClick={() => update({ wallpaper: { kind: 'custom', id: c.key } })}
                >
                  <span
                    className="wp-thumb"
                    style={{ background: `center / cover no-repeat url("${c.url}")` }}
                  >
                    {active && (
                      <span className="wp-check">
                        <Check size={12} strokeWidth={3.4} />
                      </span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost btn--danger"
                  onClick={() => void removeCustom(c.key)}
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            );
          })}

          <button type="button" className="wp-card wp-card--add" onClick={() => fileRef.current?.click()}>
            <span className="wp-thumb wp-thumb--add">
              <Upload size={18} strokeWidth={2} />
            </span>
            <span className="wp-name">Add image…</span>
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => void onUpload(e.target.files?.[0])}
        />
        {error && <p className="st-error">{error}</p>}
        <p className="st-note">
          Images stay in this browser's local database. They are never uploaded anywhere.
        </p>
      </Group>

      <Group title="Treatment">
        <Row title="Dim" sub="Darkens the wallpaper so text and glass stay readable over it." stacked>
          <Slider
            label="Wallpaper dim"
            min={0}
            max={0.65}
            step={0.01}
            value={settings.wallpaperDim}
            onChange={(v) => update({ wallpaperDim: v })}
            trailing={<span className="slider-value t-num">{Math.round(settings.wallpaperDim * 100)}%</span>}
          />
        </Row>
        <Row title="Blur" sub="Softens a busy photograph behind the interface." stacked>
          <Slider
            label="Wallpaper blur"
            min={0}
            max={24}
            step={1}
            value={settings.wallpaperBlur}
            onChange={(v) => update({ wallpaperBlur: v })}
            trailing={<span className="slider-value t-num">{settings.wallpaperBlur}px</span>}
          />
        </Row>
      </Group>
    </>
  );
}
