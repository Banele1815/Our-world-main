import { useState } from 'react';
import { Gift, LockKeyhole, Plus, X } from 'lucide-react';
import { dateLabel } from '../lib/utils.js';
import { Header } from '../components/ui.jsx';
import { Media } from '../components/Media.jsx';

export function Letters({ list, formRecord, signed, uid }) {
  const [open, setOpen] = useState(null);
  const make = () =>
    formRecord('letter', 'Write an Open When letter', [
      { name: 'title', label: 'Open when…', placeholder: 'you miss me', required: true },
      { name: 'body', label: 'Your letter', type: 'textarea', required: true },
      { name: 'unlock_at', label: 'Keep it locked until (optional)', type: 'datetime-local' },
      { name: 'file', label: 'Add a private photo or audio', type: 'file' },
    ]);
  return (
    <>
      <Header
        eyebrow="A NOTE FOR ANOTHER MOMENT"
        title="Open when…"
        subtitle="Little pieces of you, waiting for just the right day."
        right={
          <button className="primary-btn" onClick={make}>
            <Plus size={15} /> Write a letter
          </button>
        }
      />
      <div className="letter-grid">
        {list.length
          ? list.map((r) => {
              const locked = r.data?.unlock_at && new Date(r.data.unlock_at) > new Date();
              return (
                <button className="letter-card" key={r.id} onClick={() => !locked && setOpen(r)}>
                  <span>{locked ? <LockKeyhole /> : <Gift />}</span>
                  <b>Open when {r.title.replace(/^open when\s*/i, '')}</b>
                  <small>
                    {locked
                      ? `Opens ${dateLabel(r.data.unlock_at)}`
                      : 'A little something, just for you'}
                  </small>
                </button>
              );
            })
          : [
              'you’re feeling low',
              'you miss me',
              'you need a little courage',
              'you can’t sleep',
              'you need to smile',
              'you want to feel loved',
            ].map((x) => (
              <button className="letter-card sample" onClick={make} key={x}>
                <span>
                  <Gift />
                </span>
                <b>Open when {x}</b>
                <small>Write the first letter ♡</small>
              </button>
            ))}
      </div>
      {open && (
        <div className="letter-open">
          <button className="close-line" onClick={() => setOpen(null)}>
            <X size={15} />
          </button>
          <span>♡ &nbsp; A LETTER FOR YOU</span>
          <h2>{open.title}</h2>
          <p>{open.body}</p>
          {open.media_path && (
            <Media path={open.media_path} type={open.data?.file?.type} signed={signed} />
          )}
          <small>With love · {dateLabel(open.created_at)}</small>
        </div>
      )}
    </>
  );
}
