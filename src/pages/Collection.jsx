import { Music, Play, Plus } from 'lucide-react';
import { dateLabel } from '../lib/utils.js';
import { Header } from '../components/ui.jsx';

export function Collection({ title, subtitle, icon: Icon, kind, records, formRecord, extra }) {
  const fields =
    kind === 'song'
      ? [
          { name: 'title', label: 'Song or playlist name', required: true },
          { name: 'artist', label: 'Artist' },
          { name: 'note', label: 'Why does this sound like us?', type: 'textarea' },
          { name: 'url', label: 'Official song or playlist link', placeholder: 'https://…' },
        ]
      : [
          { name: 'title', label: 'Milestone', required: true },
          { name: 'date', label: 'Date', type: 'date' },
          { name: 'body', label: 'The story behind it', type: 'textarea' },
        ];
  const form = () =>
    formRecord(kind, kind === 'song' ? 'Add to your soundtrack' : 'Add a milestone', fields);
  return (
    <>
      <Header
        eyebrow={kind === 'song' ? 'SOUNDTRACK TO YOUR STORY' : 'THE STORY SO FAR'}
        title={title + '.'}
        subtitle={subtitle}
        right={
          <button className="primary-btn" onClick={form}>
            <Plus size={15} /> Add {kind === 'song' ? 'a song' : 'a milestone'}
          </button>
        }
      />
      {extra}
      <div className={kind === 'song' ? 'song-list' : 'timeline-list'}>
        {records.length ? (
          records.map((r) =>
            kind === 'song' ? (
              <article className="song-item" key={r.id}>
                <div className="album-icon">
                  <Music size={18} />
                </div>
                <span>
                  <b>{r.title}</b>
                  <small>{r.data?.artist || r.body}</small>
                  {r.data?.note && <em>{r.data.note}</em>}
                </span>
                {r.data?.url && (
                  <a href={r.data.url} target="_blank" rel="noreferrer">
                    <Play size={16} />
                  </a>
                )}
              </article>
            ) : (
              <article key={r.id}>
                <i />
                <small>{r.data?.date ? dateLabel(r.data.date) : dateLabel(r.created_at)}</small>
                <b>{r.title}</b>
                <p>{r.body}</p>
              </article>
            ),
          )
        ) : (
          <div className="empty-state-box">
            <Icon size={26} />
            <h3>Your {kind === 'song' ? 'shared playlist' : 'timeline'} is waiting.</h3>
            <p>Add the first item you want to keep close.</p>
            <button className="primary-btn" onClick={form}>
              <Plus size={14} /> Add {kind === 'song' ? 'a song' : 'a milestone'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export function SongSeed() {
  return (
    <div className="feature-banner">
      <div>
        <span className="panel-kicker">A SONG FOR THIS MOMENT</span>
        <h2>Every song can hold a little story.</h2>
        <p>Add a link from the official music service; playback happens there.</p>
      </div>
      <Music size={30} />
    </div>
  );
}
