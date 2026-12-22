import { Heart } from 'lucide-react';
import { dateLabel } from '../lib/utils.js';
import { EmptyState } from './ui.jsx';

export function Timeline({ records }) {
  const sorted = [...records].sort(
    (a, b) => new Date(a.data?.date || a.created_at) - new Date(b.data?.date || b.created_at),
  );
  return (
    <div className="timeline-list">
      {sorted.length ? (
        sorted.map((r) => (
          <article key={r.id}>
            <i />
            <small>{r.data?.date ? dateLabel(r.data.date) : dateLabel(r.created_at)}</small>
            <b>{r.title}</b>
            <p>{r.body}</p>
          </article>
        ))
      ) : (
        <EmptyState icon={<Heart />} text="Add the first milestone in your story." />
      )}
    </div>
  );
}
