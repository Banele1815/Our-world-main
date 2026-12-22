import { BookHeart, Pen } from 'lucide-react';
import { supabase } from '../supabase.js';
import { QUESTIONS } from '../lib/constants.js';
import { dateLabel } from '../lib/utils.js';
import { Header } from '../components/ui.jsx';

export function Journal({ list, formRecord, uid, action }) {
  const form = () =>
    formRecord('journal', 'Write in your shared journal', [
      { name: 'title', label: 'Give this entry a little title', required: true },
      { name: 'body', label: 'What’s on your mind?', type: 'textarea', required: true },
      { name: 'mood', label: 'Your mood today', placeholder: 'Calm, grateful, excited…' },
      { name: 'unlock_at', label: 'Keep private until (optional)', type: 'datetime-local' },
    ]);
  return (
    <>
      <Header
        eyebrow="THOUGHTS, SAVED FOR US"
        title="The shared journal."
        subtitle="Little things you want to remember. Words you want to keep."
        right={
          <button className="primary-btn" onClick={form}>
            <Pen size={14} /> Write an entry
          </button>
        }
      />
      <div className="feature-banner">
        <div>
          <span className="panel-kicker">A PROMPT FOR TODAY</span>
          <h2>{QUESTIONS[new Date().getDate() % QUESTIONS.length]}</h2>
          <p>Write for yourself or leave a note for both of you.</p>
        </div>
        <BookHeart size={28} />
      </div>
      {list.length ? (
        list.map((r) => (
          <article className="journal-entry" key={r.id}>
            <span className="panel-kicker">
              {r.created_by === uid ? 'YOU' : 'YOUR PERSON'} · {dateLabel(r.created_at)}
            </span>
            <h2>{r.title}</h2>
            <p>{r.body}</p>
            {r.data?.mood && <small>Feeling {r.data.mood}</small>}
            <button
              onClick={() =>
                action(async () => {
                  const { error } = await supabase
                    .from('record_reactions')
                    .upsert(
                      { record_id: r.id, user_id: uid, emoji: '❤️' },
                      { onConflict: 'record_id,user_id,emoji' },
                    );
                  if (error) throw error;
                }, 'A little heart left ♡')
              }
            >
              ♡ leave a heart
            </button>
          </article>
        ))
      ) : (
        <div className="empty-state-box">
          <BookHeart size={26} />
          <h3>Your words, held gently.</h3>
          <p>Start with one thing you’re grateful for today.</p>
          <button className="primary-btn" onClick={form}>
            Write your first entry
          </button>
        </div>
      )}
    </>
  );
}
