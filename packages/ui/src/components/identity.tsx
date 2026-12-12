import type { ReactNode } from 'react';
import { Avatar } from './avatar';

/** First column of every list: who or what the row is about, with a second line below the name. */
export function Identity({ name, note, children }: { name: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} />
      <div className="min-w-0">
        {/* A link in place of the plain name. */}
        <p className="font-semibold break-words text-foreground">{children ?? name}</p>
        {note ? <p className="text-xs break-all text-muted-foreground">{note}</p> : null}
      </div>
    </div>
  );
}
