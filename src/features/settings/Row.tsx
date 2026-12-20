import type { ReactNode } from 'react';

/** A labelled settings row, matching macOS System Settings proportions. */
export function Row({
  title, sub, children, stacked,
}: { title: string; sub?: string; children?: ReactNode; stacked?: boolean }) {
  return (
    <div className={`row${stacked ? ' row--stacked' : ''}`}>
      <div className="row-label">
        <div className="row-title">{title}</div>
        {sub && <div className="row-sub">{sub}</div>}
      </div>
      {children}
    </div>
  );
}

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="st-group">
      {title && <h2 className="group-title">{title}</h2>}
      <div className="group">{children}</div>
    </section>
  );
}
