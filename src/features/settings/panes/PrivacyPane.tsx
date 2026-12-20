import { useCallback, useEffect, useState } from 'react';
import { clearIconCache, iconCacheSize } from '@/lib/favicons';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Switch } from '@/ui/Switch';
import {
  faviconsPossible, hasPermission, isExtension, requestPermission, revokePermission,
} from '@/lib/browser';
import type { Settings } from '@/lib/types';

type OptionalPermission = 'topSites' | 'bookmarks' | 'history' | 'favicon';

const OPTIONAL = [
  {
    key: 'topSites' as const,
    title: 'Frequently visited sites',
    sub: 'Lets the Frequently Visited widget read the list your browser already keeps. The list is never sent anywhere.',
  },
  {
    key: 'bookmarks' as const,
    title: 'Bookmarks',
    sub: 'Lets the Bookmarks widget and the side panel read your bookmarks. Read-only; GlassOS never changes them.',
  },
  {
    key: 'history' as const,
    title: 'History',
    sub: 'Lets the search field complete pages you have already visited, and fills the side panel’s History tab.',
  },
  {
    key: 'favicon' as const,
    title: 'Site icons',
    sub: faviconsPossible()
      ? 'Lets GlassOS show the real icon for a site, served from the cache your browser already holds. Without it, tiles show a tinted monogram instead. No icon is ever fetched from a third party either way.'
      : 'This browser has no local favicon service, so GlassOS draws tinted monograms instead. Nothing is fetched from a third party.',
    unavailable: !faviconsPossible(),
  },
];

export function PrivacyPane() {
  const { settings, update, reset } = useSettings();
  const [state, setState] = useState<Record<string, boolean>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [iconCount, setIconCount] = useState<number | null>(null);

  useEffect(() => {
    void iconCacheSize().then(setIconCount);
  }, [settings.siteIconsFromSite]);

  const refresh = useCallback(async () => {
    const entries = await Promise.all(
      OPTIONAL.map(async (p) => [p.key, await hasPermission([p.key])] as const),
    );
    setState(Object.fromEntries(entries));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggle = async (key: OptionalPermission, next: boolean) => {
    const ok = next ? await requestPermission([key]) : !(await revokePermission([key]));
    const granted = next ? ok : false;
    setState((s) => ({ ...s, [key]: granted }));
    update((s: Settings) => ({ grants: { ...s.grants, [key]: granted } }));
  };

  return (
    <>
      <Group title="What GlassOS always has">
        <Row
          title="Local storage"
          sub="Your settings, notes, reminders and reading list, kept in this browser's extension storage."
        >
          <span className="st-badge">Required</span>
        </Row>
      </Group>

      <Group title="Optional access">
        {OPTIONAL.map((p) => (
          <Row key={p.key} title={p.title} sub={p.sub}>
            <Switch
              checked={Boolean(state[p.key])}
              disabled={!isExtension || Boolean((p as { unavailable?: boolean }).unavailable)}
              onChange={(v) => void toggle(p.key, v)}
              label={p.title}
            />
          </Row>
        ))}
      </Group>

      <Group title="Network">
        <Row
          title="Weather"
          sub={
            settings.weather.place
              ? `Requests the forecast for ${settings.weather.place.name} from Open-Meteo, at most every fifteen minutes.`
              : 'No city chosen, so no weather request is made.'
          }
        >
          <Switch
            checked={settings.weather.enabled}
            onChange={(v) => update({ weather: { ...settings.weather, enabled: v } })}
            label="Weather requests"
          />
        </Row>
        <Row
          title="Search suggestions"
          sub="Off by default. When on, what you type goes to the search engine you chose, exactly as it would in the address bar."
        >
          <span className="st-badge">{settings.search.suggestions ? 'On' : 'Off'}</span>
        </Row>
        <Row
          title="Site icons from each site"
          sub={
            iconCount === null
              ? 'Asks each site for its own icon, so tiles show the real thing rather than a letter. The request goes to that site and to no one else; there is no third-party icon service. Each site is asked once and the answer is remembered.'
              : `Asks each site for its own icon, so tiles show the real thing rather than a letter. The request goes to that site and to no one else; there is no third-party icon service. ${iconCount} ${iconCount === 1 ? 'site is' : 'sites are'} remembered.`
          }
        >
          <div className="st-actions">
            {iconCount ? (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  void clearIconCache().then(() => setIconCount(0));
                }}
              >
                Forget
              </button>
            ) : null}
            <Switch
              checked={settings.siteIconsFromSite}
              onChange={(v) => update({ siteIconsFromSite: v })}
              label="Site icons from each site"
            />
          </div>
        </Row>
      </Group>

      <p className="st-note">
        GlassOS has no analytics, no telemetry and no remote server of its own. It injects no
        scripts into the pages you visit. It has no content script at all. The only outbound
        requests it ever makes are the two listed above, and both are yours to switch off.
      </p>

      <Group title="Reset">
        <Row title="Restore all defaults" sub="Settings only. Your notes, reminders and reading list are kept.">
          {confirmReset ? (
            <div className="st-actions">
              <button type="button" className="btn btn--sm" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--sm btn--accent"
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                }}
              >
                Reset
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn--sm" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={13} /> Reset…
            </button>
          )}
        </Row>
      </Group>

      {!isExtension && (
        <p className="st-error">
          <AlertTriangle size={13} /> Permission controls need the extension runtime; this page is
          running as a plain web page.
        </p>
      )}
    </>
  );
}
