import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { supabase } from '../supabase.js';
import { QUESTIONS } from '../lib/constants.js';
import { localDate, dayNumber } from '../lib/utils.js';

export function DailyQuestion({ space, profile, partner, flash }) {
  const [ans, setAns] = useState([]),
    [text, setText] = useState('');
  const date = localDate();
  useEffect(() => {
    supabase
      .from('daily_answers')
      .select('*')
      .eq('space_id', space.id)
      .eq('question_date', date)
      .then(({ data }) => setAns(data || []));
  }, [space, date]);
  async function submit(e) {
    e.preventDefault();
    const { error } = await supabase.from('daily_answers').upsert(
      {
        space_id: space.id,
        question_date: date,
        user_id: (await supabase.auth.getUser()).data.user.id,
        answer: text,
      },
      { onConflict: 'space_id,question_date,user_id' },
    );
    if (error) flash(error.message);
    else {
      setText('');
      const { data } = await supabase
        .from('daily_answers')
        .select('*')
        .eq('space_id', space.id)
        .eq('question_date', date);
      setAns(data || []);
      flash(
        data?.length === 2
          ? 'You both answered. Now share the moment ♡'
          : 'Saved privately until your person answers.',
      );
    }
  }
  return (
    <div className="question-panel">
      <span className="panel-kicker">TODAY, JUST FOR YOU TWO</span>
      <h3>{QUESTIONS[dayNumber() % QUESTIONS.length]}</h3>
      {ans.length < 2 ? (
        <form onSubmit={submit}>
          <textarea
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Answer privately first…"
          />
          <button className="primary-btn">
            Save privately <ArrowRight size={14} />
          </button>
        </form>
      ) : (
        ans.map((x) => (
          <p key={x.id} className="answer-line">
            <b>
              {x.user_id === profile?.user_id
                ? profile?.nickname || 'You'
                : partner?.display_name || 'Your person'}
              :
            </b>{' '}
            {x.answer}
          </p>
        ))
      )}
    </div>
  );
}

export function AnswerReveal({ space, date, profile, partner }) {
  const [a, setA] = useState([]);
  useEffect(() => {
    supabase
      .from('daily_answers')
      .select('*')
      .eq('space_id', space.id)
      .eq('question_date', date)
      .then(({ data }) => setA(data || []));
  }, [space, date]);
  return (
    <div className="revealed-answers">
      {a.map((x) => (
        <p key={x.id}>
          <b>
            {x.user_id === profile?.user_id
              ? profile?.nickname || 'You'
              : partner?.display_name || 'Your person'}
            :
          </b>{' '}
          {x.answer}
        </p>
      ))}
    </div>
  );
}
