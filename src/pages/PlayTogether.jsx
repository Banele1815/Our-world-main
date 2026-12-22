import { useState } from 'react';
import { Activity, CalendarDays, Plus } from 'lucide-react';
import { supabase } from '../supabase.js';
import { GAMES, DATE_CATEGORIES, DATES } from '../lib/constants.js';
import { Header, SectionTitle } from '../components/ui.jsx';

export function PlayTogether({
  dates = [],
  games = [],
  createRecord,
  formRecord,
  action,
  openForm,
  uid,
}) {
  const [category, setCategory] = useState('Any category'),
    [date, setDate] = useState(DATES[Math.floor(Math.random() * DATES.length)]);
  const surprise = () => {
    const choices = category === 'Any category' ? DATES : DATE_CATEGORIES[category] || DATES;
    setDate(choices[Math.floor(Math.random() * choices.length)]);
  };
  const prompts = {
    'This or That': [
      'Slow mornings or late nights?',
      'Beach day or mountain cabin?',
      'Cooking together or ordering in?',
      'Sunrise walk or sunset drive?',
    ],
    'How Well Do You Know Me?': [
      'What’s my perfect free Sunday?',
      'Which little thing always makes me laugh?',
      'What meal would cheer me up on a hard day?',
    ],
    'Would You Rather': [
      'Spontaneous road trip or a cosy weekend in?',
      'Relive our first date or skip ahead to our next trip?',
    ],
    'Truth or Dare': [
      'Truth: what tiny moment with me do you think about often?',
      'Truth: what did you first notice about me?',
    ],
    '20 Questions': [
      'Think of something we’ve done together. Your person can ask yes/no questions.',
    ],
    'Emoji Guess': ['Decode this: 🌧️ + ☕ + 🛋️ + 🎬 = ?'],
    'Relationship Trivia': [
      'What was the first place we went together?',
      'Which trip do we still talk about?',
    ],
    'Guess My Answer': ['What would my perfect slow morning look like?'],
  };
  function play(game) {
    const q = prompts[game] || prompts['This or That'];
    let txt = window.prompt(
      `${game}\n\n${q[Math.floor(Math.random() * q.length)]}\n\nWrite your answer to save it for your person:`,
    );
    if (txt?.trim())
      action(
        () => createRecord('game', game, txt, { prompt: q[0], playedAt: new Date().toISOString() }),
        'Saved your answer. Compare together when you’re both ready ♡',
      );
  }
  const bucketForm = () =>
    formRecord('date', 'Save a date idea', [
      { name: 'title', label: 'Your plan', placeholder: date, required: true },
      { name: 'category', label: 'Kind of date', placeholder: 'At home · budget-friendly' },
      { name: 'body', label: 'Details', type: 'textarea' },
    ]);
  return (
    <>
      <Header
        eyebrow="A LITTLE PLAY GOES A LONG WAY"
        title="Let’s make a moment."
        subtitle="Pick something silly, sweet, or completely unexpected."
      />
      <SectionTitle>Pick a way to play</SectionTitle>
      <div className="game-grid">
        {GAMES.map(([name, desc], i) => (
          <button className="game-tile" key={name} onClick={() => play(name)}>
            <span>{['◐', '♡', '?', '✦', '20', '☺', '⌁', '♥'][i]}</span>
            <b>{name}</b>
            <small>{desc}</small>
          </button>
        ))}
      </div>
      {games.length > 0 && (
        <>
          <SectionTitle>Answers you’ve shared</SectionTitle>
          {games.slice(0, 5).map((g) => (
            <div className="activity-row" key={g.id}>
              <span className="activity-heart">
                <Activity size={15} />
              </span>
              <span>
                <b>
                  {g.title} · {g.created_by === uid ? 'you' : 'your person'}
                </b>
                <small>
                  {g.data?.prompt} — {g.body}
                </small>
              </span>
            </div>
          ))}
        </>
      )}
      <SectionTitle>Your date idea, made for you</SectionTitle>
      <div className="feature-banner">
        <div>
          <span className="panel-kicker">TONIGHT’S POSSIBILITY</span>
          <h2>{date}</h2>
          <p>At home or out · a little time together</p>
        </div>
        <div className="date-actions">
          <select
            aria-label="Date category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>Any category</option>
            {Object.keys(DATE_CATEGORIES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button className="outline-btn" onClick={surprise}>
            Surprise us ✦
          </button>
          <button className="primary-btn" onClick={bucketForm}>
            <Plus size={14} /> Save this idea
          </button>
        </div>
      </div>
      <SectionTitle>
        Saved date ideas <small>{dates.length}</small>
      </SectionTitle>
      {dates.map((r) => (
        <div className="activity-row" key={r.id}>
          <span className="activity-heart">
            <CalendarDays size={15} />
          </span>
          <span>
            <b>{r.title}</b>
            <small>{r.data?.category || r.body}</small>
          </span>
          <button
            onClick={() =>
              action(async () => {
                const { error } = await supabase
                  .from('records')
                  .update({ data: { ...r.data, done: !r.data?.done } })
                  .eq('id', r.id);
                if (error) throw error;
              }, 'Date plan updated ♡')
            }
          >
            {r.data?.done ? 'Completed' : 'Mark done'}
          </button>
        </div>
      ))}
    </>
  );
}
