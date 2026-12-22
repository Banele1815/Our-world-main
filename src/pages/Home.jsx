import { useState } from 'react';
import {
  ArrowRight,
  BookHeart,
  CalendarDays,
  Camera,
  Check,
  Heart,
  MessageCircle,
  Music,
} from 'lucide-react';
import { supabase } from '../supabase.js';
import { MOODS, QUESTIONS } from '../lib/constants.js';
import { dateLabel, liveCounter, useClock } from '../lib/utils.js';
import { Header, SectionTitle, EmptyState, Stat } from '../components/ui.jsx';
import { AnswerReveal } from '../components/DailyQuestion.jsx';

export function Home({
  space,
  profile,
  partner,
  records,
  messages,
  startChat,
  go,
  answerCount,
  createRecord,
  refresh,
  flash,
  openForm,
  action,
  uid,
}) {
  const counter = liveCounter(space.start_date, useClock()),
    days = counter.days;
  const latest = records.find((r) => r.kind === 'memory');
  const q = QUESTIONS[Math.floor(Date.now() / 86400000) % QUESTIONS.length];
  const [answer, setAnswer] = useState(''),
    [mood, setMood] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  async function submitAnswer(e) {
    e.preventDefault();
    const { error } = await supabase
      .from('daily_answers')
      .upsert(
        { space_id: space.id, question_date: today, user_id: uid, answer },
        { onConflict: 'space_id,question_date,user_id' },
      );
    if (error) flash(error.message);
    else {
      setAnswer('');
      flash('Your answer is saved privately until you both answer ♡');
      refresh();
    }
  }
  return (
    <>
      <Header
        eyebrow={new Intl.DateTimeFormat(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })
          .format(new Date())
          .toUpperCase()}
        title={
          <>
            Good morning, {profile?.nickname || 'love'} <i>♡</i>
          </>
        }
        subtitle="A little corner of the world, just for the two of you."
        right={<span className="date-tag">✦ &nbsp; your daily moment</span>}
      />
      <section className="together-hero">
        <div>
          <p className="eyebrow">A LOVE THAT KEEPS GROWING</p>
          <h2>Every day, a little more.</h2>
          <div className="day-count">
            {days}
            <small> days together</small>
          </div>
          <p className="hero-note">
            {counter.hours} hours · {counter.minutes} minutes · {counter.seconds} seconds · since{' '}
            {dateLabel(space.start_date)}
          </p>
        </div>
        <div className="hero-aside">
          <div className="pair-avatars large">
            <span>{(profile?.nickname || 'A')[0]?.toUpperCase()}</span>
            <span>{(partner?.display_name || 'J')[0]?.toUpperCase()}</span>
          </div>
          <span>YOUR FAVOURITE STORY</span>
          <button onClick={() => go('timeline')}>♡ &nbsp; See your milestones</button>
        </div>
        <div className="hero-orbit" />
      </section>
      <div className="stats-row">
        <Stat
          label="MEMORIES"
          value={records.filter((r) => r.kind === 'memory').length}
          icon={<Camera />}
        />
        <Stat
          label="OUR SONGS"
          value={records.filter((r) => r.kind === 'song').length}
          icon={<Music />}
        />
        <Stat
          label="LITTLE PLANS"
          value={records.filter((r) => r.kind === 'bucket' && r.data?.done).length}
          icon={<Check />}
        />
        <Stat label="MESSAGES" value={messages.length} icon={<MessageCircle />} />
      </div>
      <div className="home-columns">
        <section>
          <SectionTitle>Our little world</SectionTitle>
          <div className="shortcut-grid">
            {[
              ['Continue chatting', 'A message is always close', MessageCircle, 'chat'],
              ['Send a little love', 'They could use a smile', Heart, 'us'],
              ['Revisit a memory', 'Keep the good bits close', Camera, 'memories'],
              ['Put on your song', 'A song that sounds like you', Music, 'songs'],
              ['Plan a little date', 'Make this weekend yours', CalendarDays, 'play'],
              ['Leave a note', 'For their next visit', BookHeart, 'journal'],
            ].map(([name, desc, I, v]) => (
              <button className="shortcut" key={v} onClick={() => go(v)}>
                <span className="shortcut-icon">
                  <I size={17} />
                </span>
                <b>{name}</b>
                <small>{desc}</small>
              </button>
            ))}
          </div>
          <SectionTitle action={() => go('memories')}>Recently remembered</SectionTitle>
          {latest ? (
            <div className="recent-memory">
              <div className="mini-photo">
                <Camera size={20} />
              </div>
              <div>
                <b>{latest.title}</b>
                <small>
                  {latest.data?.location || 'A little moment worth keeping'} ·{' '}
                  {dateLabel(latest.created_at)}
                </small>
              </div>
              <ArrowRight size={17} />
            </div>
          ) : (
            <EmptyState
              icon={<Camera />}
              text="Your first saved memory will live here."
              action={() => go('memories')}
            />
          )}
        </section>
        <section>
          <SectionTitle>Today’s question</SectionTitle>
          <div className="question-panel">
            <span className="panel-kicker">A LITTLE CURIOSITY</span>
            <h3>{q}</h3>
            <p>Answer privately first. You’ll see each other’s answers when you’ve both shared.</p>
            {answerCount < 2 ? (
              <form onSubmit={submitAnswer}>
                <textarea
                  placeholder="I think I’d choose…"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  required
                />
                <button className="primary-btn">
                  Save privately <ArrowRight size={14} />
                </button>
              </form>
            ) : (
              <div className="answers">
                <b>Both answers are in ♡</b>
                {/* RLS reveals only after both rows exist */}
                <AnswerReveal space={space} date={today} profile={profile} partner={partner} />
              </div>
            )}
          </div>
          <SectionTitle action={() => go('chat')}>Just happened</SectionTitle>
          {messages.length ? (
            <button className="activity-row" onClick={startChat}>
              <span className="activity-heart">
                <MessageCircle size={16} />
              </span>
              <span>
                <b>{messages.at(-1)?.sender_id === uid ? 'You' : 'Your person'} sent a message</b>
                <small>{messages.at(-1)?.body?.slice(0, 80)}</small>
              </span>
              <ArrowRight size={16} />
            </button>
          ) : (
            <EmptyState
              icon={<MessageCircle />}
              text="Say hello to get your story started."
              action={startChat}
            />
          )}
          <SectionTitle>How are you feeling?</SectionTitle>
          <div className="mood-row">
            {MOODS.slice(0, 5).map((m) => (
              <button
                key={m}
                onClick={() =>
                  action(
                    () => createRecord('mood', 'Mood check-in', m, { mood: m }),
                    `Mood saved: ${m}`,
                  )
                }
              >
                {m}
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
