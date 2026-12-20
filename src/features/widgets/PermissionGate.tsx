import { useEffect, useState, type ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { hasPermission, isExtension, requestPermission } from '@/lib/browser';
import { useSettings } from '@/store/settings';
import type { Settings } from '@/lib/types';

interface Props {
  permission: 'topSites' | 'bookmarks' | 'history';
  explain: string;
  children: ReactNode;
}

/**
 * Nothing that reads the user's browsing data renders until they have said
 * yes. The permission is optional in the manifest, requested from this button
 * (a user gesture, as the browser requires), and revocable in Settings.
 */
export function PermissionGate({ permission, explain, children }: Props) {
  const { settings, update } = useSettings();
  const [granted, setGranted] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void hasPermission([permission]).then((ok) => {
      if (!alive) return;
      setGranted(ok);
      // Keep the stored record honest if the user revoked it in browser settings.
      if (ok !== settings.grants[permission]) {
        update((s: Settings) => ({ grants: { ...s.grants, [permission]: ok } }));
      }
    });
    return () => {
      alive = false;
    };
    // `settings` and `update` are intentionally not dependencies: this runs
    // once per permission to reconcile the stored record, not on every write.
  }, [permission]);

  if (granted === null) return <div className="widget-empty" aria-busy="true" />;
  if (granted) return <>{children}</>;

  return (
    <div className="perm">
      <ShieldCheck size={22} strokeWidth={1.8} className="perm-icon" aria-hidden="true" />
      <p className="perm-text">{explain}</p>
      <button
        type="button"
        className="btn btn--accent btn--sm"
        disabled={busy || !isExtension}
        onClick={async () => {
          setBusy(true);
          const ok = await requestPermission([permission]);
          setBusy(false);
          setGranted(ok);
          if (ok) update((s: Settings) => ({ grants: { ...s.grants, [permission]: true } }));
        }}
      >
        {isExtension ? 'Allow' : 'Unavailable here'}
      </button>
    </div>
  );
}
