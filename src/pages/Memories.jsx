import { useState } from 'react';
import { Camera, Plus } from 'lucide-react';
import { dateLabel } from '../lib/utils.js';
import { Header } from '../components/ui.jsx';
import { Media } from '../components/Media.jsx';

export function Memories({ list, formRecord, signed, action, setRecordFlag }) {
  const [layout, setLayout] = useState('Grid');
  const form = () =>
    formRecord('memory', 'Save a little moment', [
      {
        name: 'title',
        label: 'What should you call this moment?',
        placeholder: 'A golden-hour kind of day',
        required: true,
      },
      {
        name: 'body',
        label: 'A little note',
        type: 'textarea',
        placeholder: 'What do you want to remember?',
      },
      { name: 'location', label: 'Where were you?', placeholder: 'Somewhere special' },
      { name: 'date', label: 'When?', type: 'date' },
      { name: 'file', label: 'Photo, video or voice note', type: 'file' },
    ]);
  return (
    <>
      <Header
        eyebrow="THE DAYS YOU WANT TO KEEP"
        title="Little moments, kept close."
        subtitle="Your private scrapbook. All the ordinary magic, in one place."
        right={
          <button className="primary-btn" onClick={form}>
            <Plus size={15} /> Add a memory
          </button>
        }
      />
      <div className="memory-of-day">
        <div>
          <span className="panel-kicker">MEMORY OF THE DAY</span>
          <h2>{list[0]?.title || 'A day worth remembering'}</h2>
          <p>
            {list[0]?.body ||
              'Save your favourite moments here, and return to them whenever you like.'}
          </p>
        </div>
        {list[0]?.media_path && (
          <Media path={list[0].media_path} type={list[0].data?.media_type} signed={signed} />
        )}
        <button onClick={form}>＋ Save a memory</button>
      </div>
      <div className="section-title-row">
        <h2>
          Your scrapbook <small>· {list.length} moments</small>
        </h2>
        <div className="segmented">
          {['Grid', 'Timeline', 'Polaroids', 'Gallery'].map((x) => (
            <button className={layout === x ? 'selected' : ''} onClick={() => setLayout(x)} key={x}>
              {x}
            </button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className={`memory-grid ${layout === 'Timeline' ? 'timeline-view' : ''}`}>
          {list.map((r) => (
            <MemoryCard
              key={r.id}
              record={r}
              signed={signed}
              action={action}
              setRecordFlag={setRecordFlag}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state-box">
          <Camera size={28} />
          <h3>Your scrapbook begins with a moment.</h3>
          <p>Add a photo, voice note, place and caption to remember this day.</p>
          <button className="primary-btn" onClick={form}>
            Add your first memory
          </button>
        </div>
      )}
    </>
  );
}

export function MemoryCard({ record, signed, action, setRecordFlag }) {
  const fav = Boolean(record.data?.favorite);
  const type = record.data?.media_type;
  const playable = type?.startsWith('video/') || type?.startsWith('audio/');
  const favorite = () => action(() => setRecordFlag(record, 'favorite', !fav));
  return (
    <article className="memory-tile">
      <div className={`memory-image ${playable ? 'playable' : ''}`}>
        {record.media_path ? (
          <Media path={record.media_path} type={type} signed={signed} alt={record.title} />
        ) : (
          <div className="photo-placeholder">
            <Camera size={26} />
          </div>
        )}
        <button onClick={favorite} className="favorite-btn">
          {fav ? '♥' : '♡'}
        </button>
        <b>{record.title}</b>
      </div>
      <div className="memory-meta">
        <span>{record.data?.location || 'A moment together'}</span>
        <span>
          {record.data?.date ? dateLabel(record.data.date) : dateLabel(record.created_at)}
        </span>
      </div>
      {record.body && <p className="memory-caption">{record.body}</p>}
    </article>
  );
}
