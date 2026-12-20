import { Widget } from './Widget';
import { PermissionGate } from './PermissionGate';
import { SiteTile } from '@/ui/SiteTile';
import { getRecentBookmarks, getTopSites, hostOf, openUrl, type LinkItem } from '@/lib/browser';
import { useAsync } from '@/lib/hooks';
import { useSettings } from '@/store/settings';

function LinkRows({ items, empty }: { items: LinkItem[]; empty: string }) {
  if (!items.length) return <p className="widget-empty">{empty}</p>;
  return (
    <ul className="ll-list">
      {items.map((i) => (
        <li key={i.url}>
          <a
            className="ll-row"
            href={i.url}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              openUrl(i.url);
            }}
          >
            <SiteTile url={i.url} title={i.title} size={26} radius={7} />
            <span className="ll-title truncate">{i.title}</span>
            <span className="ll-host truncate">{hostOf(i.url)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Most-visited sites, behind the optional `topSites` permission. */
export function TopSitesWidget({ span }: { span: 1 | 2 }) {
  const { settings } = useSettings();
  const limit = span === 2 ? 8 : 5;
  const { data } = useAsync<LinkItem[]>(() => getTopSites(limit), [settings.grants.topSites, limit], []);
  return (
    <Widget span={span} label="Frequently visited" title="Frequently Visited">
      <PermissionGate
        permission="topSites"
        explain="Show the sites you visit most. The list is read in the browser and never leaves it."
      >
        <LinkRows items={data} empty="No sites yet." />
      </PermissionGate>
    </Widget>
  );
}

/** Recent bookmarks, behind the optional `bookmarks` permission. */
export function BookmarksWidget({ span }: { span: 1 | 2 }) {
  const { settings } = useSettings();
  const limit = span === 2 ? 8 : 5;
  const { data } = useAsync<LinkItem[]>(
    () => getRecentBookmarks(limit),
    [settings.grants.bookmarks, limit],
    [],
  );
  return (
    <Widget span={span} label="Bookmarks" title="Recent Bookmarks">
      <PermissionGate
        permission="bookmarks"
        explain="Show your most recent bookmarks here. They are read in the browser and never leave it."
      >
        <LinkRows items={data} empty="No bookmarks yet." />
      </PermissionGate>
    </Widget>
  );
}

/** The user's own shortcut list, as a compact widget. */
export function QuickLinksWidget({ span }: { span: 1 | 2 }) {
  const { settings } = useSettings();
  return (
    <Widget span={span} label="Quick links" title="Quick Links">
      <LinkRows
        items={settings.shortcuts.slice(0, span === 2 ? 8 : 5).map((s) => ({ title: s.title, url: s.url }))}
        empty="Add a shortcut to see it here."
      />
    </Widget>
  );
}
