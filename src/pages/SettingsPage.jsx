import { useState } from 'react';
import { Download, LogOut, Shield } from 'lucide-react';
import { supabase } from '../supabase.js';
import { fetchRows } from '../lib/fetch.js';
import { dateLabel } from '../lib/utils.js';
import { Header } from '../components/ui.jsx';

export function SettingsPage({
  profile,
  partner,
  space,
  saveProfile,
  action,
  signOut,
  dark,
  setDark,
  installPrompt,
}) {
  const [nickname, setNickname] = useState(profile?.nickname || ''),
    [song, setSong] = useState(profile?.favorite_song || ''),
    [food, setFood] = useState(profile?.favorite_food || ''),
    [quote, setQuote] = useState(profile?.quote || ''),
    [birthday, setBirthday] = useState(profile?.birthday || ''),
    [color, setColor] = useState(profile?.favorite_color || ''),
    [loveLanguage, setLoveLanguage] = useState(profile?.love_language || ''),
    [startDate, setStartDate] = useState(space.start_date),
    [activityNotifications, setActivityNotifications] = useState(
      localStorage.getItem('activity-notifications') === 'on' ||
        localStorage.getItem('love-notifications') === 'on',
    ),
    [messageNotifications, setMessageNotifications] = useState(
      localStorage.getItem('message-notifications') === 'on',
    );
  const form = () =>
    action(
      () =>
        saveProfile({
          nickname,
          favorite_song: song,
          favorite_food: food,
          quote,
          birthday,
          favorite_color: color,
          love_language: loveLanguage,
        }),
      'Your profile is updated ♡',
    );
  return (
    <>
      <Header
        eyebrow="MAKE YOUR LITTLE WORLD YOURS"
        title="Settings & your profile."
        subtitle="The small details that make this feel like home."
      />
      <div className="settings-grid">
        <section className="setting-card">
          <span className="panel-kicker">YOUR PROFILE</span>
          <label>
            Your name or nickname
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="What should your person call you?"
            />
          </label>
          <label>
            Favourite song
            <input
              value={song}
              onChange={(e) => setSong(e.target.value)}
              placeholder="A song that feels like you"
            />
          </label>
          <label>
            Favourite food
            <input
              value={food}
              onChange={(e) => setFood(e.target.value)}
              placeholder="A perfect comfort meal"
            />
          </label>
          <label>
            Your little quote
            <input
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="A few words about you"
            />
          </label>
          <label>
            Birthday
            <input type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} />
          </label>
          <label>
            Favourite colour
            <input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="A colour you love"
            />
          </label>
          <label>
            Love language
            <input
              value={loveLanguage}
              onChange={(e) => setLoveLanguage(e.target.value)}
              placeholder="Quality time, words, little acts…"
            />
          </label>
          <button className="primary-btn" onClick={form}>
            Save profile
          </button>
        </section>
        <section className="setting-card">
          <span className="panel-kicker">YOUR EXPERIENCE</span>
          <div className="setting-line">
            <span>
              <b>Dark appearance</b>
              <small>A softer look for late nights.</small>
            </span>
            <button
              className={`toggle ${dark ? 'on' : ''}`}
              onClick={() => {
                const next = !dark;
                setDark(next);
                localStorage.setItem('dark-theme', next ? 'on' : 'off');
              }}
            />
          </div>
          <div className="setting-line">
            <span>
              <b>Install on this phone</b>
              <small>Add your private world to the home screen.</small>
            </span>
            {installPrompt ? (
              <button className="text-link" onClick={() => installPrompt.prompt()}>
                INSTALL
              </button>
            ) : (
              <small>Use your browser’s “Add to Home Screen”</small>
            )}
          </div>
          <div className="setting-line">
            <span>
              <b>Since you became “us”</b>
              <small>{dateLabel(space.start_date)}</small>
            </span>
            <input
              aria-label="Relationship start date"
              type="date"
              value={startDate}
              onChange={async (e) => {
                const next = e.target.value;
                setStartDate(next);
                const { error } = await supabase
                  .from('spaces')
                  .update({ start_date: next })
                  .eq('id', space.id);
                if (error) action(() => Promise.reject(error), error.message);
                else action(async () => {}, 'Relationship date updated ♡');
              }}
            />
          </div>
          <div className="setting-line">
            <span>
              <b>Your person</b>
              <small>{partner?.display_name || 'Only your paired account'}</small>
            </span>
          </div>
          <div className="setting-line">
            <span>
              <b>Message notifications</b>
              <small>Get a discreet alert when a new message arrives.</small>
            </span>
            <button
              aria-label="Toggle message notifications"
              className={messageNotifications ? 'toggle on' : 'toggle'}
              onClick={async () => {
                if (
                  !messageNotifications &&
                  'Notification' in window &&
                  Notification.permission === 'default'
                )
                  await Notification.requestPermission();
                const next = !messageNotifications;
                setMessageNotifications(next);
                localStorage.setItem('message-notifications', next ? 'on' : 'off');
              }}
            />
          </div>
          <div className="setting-line">
            <span>
              <b>Partner activity</b>
              <small>Know when your person adds something to your shared world.</small>
            </span>
            <button
              aria-label="Toggle partner activity notifications"
              className={activityNotifications ? 'toggle on' : 'toggle'}
              onClick={async () => {
                if (
                  !activityNotifications &&
                  'Notification' in window &&
                  Notification.permission === 'default'
                )
                  await Notification.requestPermission();
                const next = !activityNotifications;
                setActivityNotifications(next);
                localStorage.setItem('activity-notifications', next ? 'on' : 'off');
                localStorage.setItem('love-notifications', next ? 'on' : 'off');
              }}
            />
          </div>
          <p className="notification-note">
            Live alerts work while the app is open. Browser permission enables alerts when it is in
            the background.
          </p>
          <div className="setting-line">
            <span>
              <b>Privacy</b>
              <small>RLS-protected database and private media.</small>
            </span>
            <Shield size={18} />
          </div>
          <button className="outline-btn signout" onClick={signOut}>
            <LogOut size={15} /> Sign out of this device
          </button>
        </section>
        <section className="setting-card">
          <span className="panel-kicker">YOUR DATA</span>
          <p>
            Everything in your space can be exported or deleted by the project owner through the
            configured backend. Ask the owner before removing the relationship space.
          </p>
          <button
            className="outline-btn"
            onClick={async () => {
              let records, messages, answers;
              try {
                [records, messages, answers] = await Promise.all(
                  ['records', 'messages', 'daily_answers'].map((table) =>
                    fetchRows(() =>
                      supabase.from(table).select('*').eq('space_id', space.id).order('id'),
                    ),
                  ),
                );
              } catch (e) {
                action(() => Promise.reject(e));
                return;
              }
              const blob = new Blob(
                [
                  JSON.stringify(
                    { space, members: [profile, partner], records, messages, answers },
                    null,
                    2,
                  ),
                ],
                { type: 'application/json' },
              );
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'our-little-world-export.json';
              a.click();
            }}
          >
            <Download size={15} /> Export my little world
          </button>
        </section>
      </div>
    </>
  );
}
