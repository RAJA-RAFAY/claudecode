import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { Group, Row } from '../Row';
import { Switch } from '@/ui/Switch';
import { SiteTile } from '@/ui/SiteTile';
import { ENGINES, engineById } from '@/lib/engines';
import { hasSuggestPermission, requestSuggestPermission, suggestOrigin } from '@/features/search/suggest';
import { hostOf, isExtension } from '@/lib/browser';

export function SearchPane() {
  const { settings, update } = useSettings();
  const engine = engineById(settings.search.engineId);
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    void hasSuggestPermission(engine).then(setGranted);
  }, [engine]);

  const set = (patch: Partial<typeof settings.search>) =>
    update({ search: { ...settings.search, ...patch } });

  return (
    <>
      <Group title="Default engine">
        <ul className="engine-list">
          {ENGINES.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                className={`engine${e.id === engine.id ? ' is-on' : ''}`}
                aria-pressed={e.id === engine.id}
                onClick={() => set({ engineId: e.id })}
              >
                <SiteTile url={`https://${e.host}`} title={e.name} size={26} radius={7} />
                <span className="engine-name">{e.name}</span>
                <span className="engine-host truncate">{e.host}</span>
                {e.id === engine.id && <Check size={14} className="engine-check" />}
              </button>
            </li>
          ))}
        </ul>
      </Group>

      <Group title="Suggestions">
        <Row
          title="Live suggestions"
          sub={
            engine.suggest
              ? `Sends what you type to ${hostOf(engine.suggest)} as you type it.`
              : `${engine.name} does not publish a suggestion feed.`
          }
        >
          <Switch
            checked={settings.search.suggestions && granted}
            disabled={!engine.suggest || !isExtension}
            label="Live search suggestions"
            onChange={async (v) => {
              if (!v) {
                set({ suggestions: false });
                return;
              }
              const ok = await requestSuggestPermission(engine);
              setGranted(ok);
              set({ suggestions: ok });
            }}
          />
        </Row>
        <Row
          title="Complete from history"
          sub="Offers pages you have already visited. Needs the history permission."
        >
          <Switch
            checked={settings.search.historyInline}
            onChange={(v) => set({ historyInline: v })}
            label="Complete from history"
          />
        </Row>
      </Group>

      <p className="st-note">
        With suggestions off, the search field makes no network requests at all, and nothing is sent
        anywhere until you press Return.
        {engine.suggest && !granted && settings.search.suggestions && (
          <>
            {' '}
            Access to <code>{suggestOrigin(engine)}</code> has not been granted yet.
          </>
        )}
      </p>
    </>
  );
}
