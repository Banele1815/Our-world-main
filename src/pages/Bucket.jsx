import { CalendarDays, Check, Plus } from 'lucide-react';
import { supabase } from '../supabase.js';
import { dateLabel } from '../lib/utils.js';
import { Header, SectionTitle, EmptyState } from '../components/ui.jsx';

export function Bucket({ list, formRecord, action }) {
  const form = () =>
    formRecord('bucket', 'Add to your someday list', [
      {
        name: 'title',
        label: 'What should you do together?',
        placeholder: 'Watch the sunrise',
        required: true,
      },
      { name: 'body', label: 'Add a little detail', type: 'textarea' },
    ]);
  async function toggle(r) {
    const { error } = await supabase
      .from('records')
      .update({ data: { ...r.data, done: !r.data?.done, completed_at: new Date().toISOString() } })
      .eq('id', r.id);
    if (error) action(() => Promise.reject(error), error.message);
    else
      action(
        async () => {},
        r.data?.done ? 'Moved back to someday.' : 'One for the “we did it” list ✦',
      );
  }
  const todo = list.filter((x) => !x.data?.done),
    done = list.filter((x) => x.data?.done);
  return (
    <>
      <Header
        eyebrow="SOMEDAY, TOGETHER"
        title="A list of little adventures."
        subtitle="Dream it up now. Look back on it together later."
        right={
          <button className="primary-btn" onClick={form}>
            <Plus size={15} /> Add an idea
          </button>
        }
      />
      <div className="feature-banner">
        <div>
          <span className="panel-kicker">YOUR NEXT LITTLE ADVENTURE</span>
          <h2>Make a plan, then make it a memory.</h2>
          <p>Big adventures and small plans belong here.</p>
        </div>
        <CalendarDays size={30} />
      </div>
      <SectionTitle>
        Things to do <small>· {todo.length} for someday</small>
      </SectionTitle>
      {todo.length ? (
        todo.map((r) => (
          <div className="bucket-row" key={r.id}>
            <button className="check-box" onClick={() => toggle(r)} aria-label="Mark completed" />
            <span>
              <b>{r.title}</b>
              {r.body && <small>{r.body}</small>}
            </span>
          </div>
        ))
      ) : (
        <EmptyState
          icon={<Check />}
          text="All caught up. Add a new little adventure!"
          action={form}
        />
      )}
      <SectionTitle>
        Things you’ve done ♡ <small>· {done.length}</small>
      </SectionTitle>
      {done.map((r) => (
        <div className="bucket-row completed" key={r.id}>
          <button className="check-box checked" onClick={() => toggle(r)}>
            <Check size={13} />
          </button>
          <span>
            <b>{r.title}</b>
            <small>Made real together · {dateLabel(r.data?.completed_at || r.updated_at)}</small>
          </span>
        </div>
      ))}
    </>
  );
}
