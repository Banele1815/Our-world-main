import { Activity, BookHeart, Camera, Check, Heart, MapPin, Music, Plus } from 'lucide-react';
import { LOVE } from '../lib/constants.js';
import { dateLabel } from '../lib/utils.js';
import { Header, SectionTitle } from '../components/ui.jsx';
import { DailyQuestion } from '../components/DailyQuestion.jsx';
import { Timeline } from '../components/Timeline.jsx';

export function Us({
  space,
  records,
  createRecord,
  refresh,
  flash,
  action,
  profile,
  partner,
  formRecord,
  openForm,
  setView,
  uid,
}) {
  const days = Math.floor((Date.now() - new Date(space.start_date + 'T00:00:00')) / 864e5);
  const miles = records.filter((r) => r.kind === 'milestone');
  const compliments = records.filter((r) => r.kind === 'compliment');
  const notifications = records.filter((r) => r.kind === 'notification' && r.created_by !== uid);
  const comfort = [
    'You make ordinary days feel special.',
    'I love the way you show up, even in small moments.',
    'You are my favourite place to land.',
    'The world feels softer when we’re on the same team.',
    'You make being myself feel easy.',
  ];
  const compliment = () => {
    if (compliments.length) {
      const r = compliments[Math.floor(Math.random() * compliments.length)];
      flash(r.body || r.title);
    } else flash(comfort[Math.floor(Math.random() * comfort.length)]);
  };
  const addCompliment = () =>
    formRecord('compliment', 'Save a little kindness', [
      {
        name: 'title',
        label: 'A reason to smile',
        placeholder: 'You make ordinary days feel special.',
        required: true,
      },
      {
        name: 'category',
        label: 'A little category',
        placeholder: 'Love, appreciation, funny, cute…',
      },
    ]);
  return (
    <>
      <Header
        eyebrow="THE TWO OF YOU"
        title="Your little world."
        subtitle="The story you’re writing together, one small moment at a time."
      />
      <section className="together-hero compact">
        <div>
          <p className="eyebrow">SINCE {dateLabel(space.start_date).toUpperCase()}</p>
          <h2>Better, because it’s us.</h2>
          <div className="day-count">
            {days}
            <small> days together</small>
          </div>
        </div>
        <div className="hero-aside">
          <div className="pair-avatars large">
            <span>{(profile?.nickname || 'A')[0]}</span>
            <span>{(partner?.display_name || 'J')[0]}</span>
          </div>
          <span>
            {profile?.nickname || 'You'} + {partner?.display_name || 'your person'}
          </span>
        </div>
      </section>
      <SectionTitle>Pocketfuls of love</SectionTitle>
      <LoveSend
        send={(label) =>
          action(
            () =>
              createRecord(
                'notification',
                label,
                `${profile?.nickname || 'Your person'} sent you a little love.`,
                { message: label },
              ),
            `${label} · sent ♡`,
          )
        }
      />
      <div className="compliment-panel">
        <div>
          <span className="panel-kicker">THE COMPLIMENT BOX</span>
          <h3>Need a reason to smile?</h3>
          <p>Keep the kind things close. Open one whenever you want.</p>
        </div>
        <div>
          <button className="outline-btn" onClick={addCompliment}>
            <Plus size={13} /> Save a compliment
          </button>
          <button className="primary-btn" onClick={compliment}>
            Give me a reason to smile ♡
          </button>
        </div>
      </div>
      {notifications.length > 0 && (
        <>
          <SectionTitle>Little notes waiting for you</SectionTitle>
          {notifications.slice(0, 5).map((n) => (
            <div className="activity-row" key={n.id}>
              <span className="activity-heart">
                <Heart size={15} />
              </span>
              <span>
                <b>{n.title}</b>
                <small>
                  {n.body} · {dateLabel(n.created_at)}
                </small>
              </span>
            </div>
          ))}
        </>
      )}
      <div className="feature-columns">
        <div>
          <SectionTitle>Our story so far</SectionTitle>
          <Timeline records={miles} />
          <SectionTitle>Shared moods</SectionTitle>
          {records
            .filter((r) => r.kind === 'mood')
            .slice(0, 6)
            .map((m) => (
              <div className="activity-row" key={m.id}>
                <span className="activity-heart">☀</span>
                <span>
                  <b>{m.data?.mood || m.body}</b>
                  <small>
                    {m.created_by === uid ? 'You' : 'Your person'} · {dateLabel(m.created_at)}
                  </small>
                </span>
              </div>
            ))}
        </div>
        <div>
          <SectionTitle>Our little world</SectionTitle>
          <div className="shortcut-grid">
            {[
              ['Memories', Camera, 'memories'],
              ['Our songs', Music, 'songs'],
              ['Journal', BookHeart, 'journal'],
              ['Play together', Activity, 'play'],
              ['Love map', MapPin, 'map'],
              ['Bucket list', Check, 'bucket'],
            ].map(([n, I, v]) => (
              <button className="shortcut" key={v} onClick={() => setView(v)}>
                <span className="shortcut-icon">
                  <I size={17} />
                </span>
                <b>{n}</b>
              </button>
            ))}
          </div>
          <SectionTitle>Your relationship question</SectionTitle>
          <DailyQuestion space={space} profile={profile} partner={partner} flash={flash} />
        </div>
      </div>
    </>
  );
}

export function LoveSend({ send }) {
  return (
    <div className="love-send-grid">
      {LOVE.map((l, i) => (
        <button key={l} onClick={() => send(l)}>
          <span>{['♡', '⌁', '✧', '❀', '✦', '♥'][i]}</span>
          <b>{l}</b>
          <small>Send a little note</small>
        </button>
      ))}
    </div>
  );
}
