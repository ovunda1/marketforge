// A section (M11c): a small uppercase label over a dotted rule, no box. `right` holds
// controls on the same line.
import type { ReactNode } from "react";

export function Panel({ id, title, right, className, children, headingId }: {
  id?: string; title: ReactNode; right?: ReactNode; className?: string; children: ReactNode; headingId?: string;
}) {
  const hid = headingId ?? (id ? `${id}-h` : undefined);
  return (
    <section id={id} className={`panel${className ? ` ${className}` : ""}`} aria-labelledby={hid}>
      <div className="panel-h">
        <h2 id={hid}>{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}
