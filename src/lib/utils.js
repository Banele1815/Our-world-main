import { useEffect, useState } from 'react';

export const dateLabel = (date) =>
  new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(
    new Date(date),
  );

export const dateTimeLabel = (date) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(date),
  );

export function groupBy(arr, key) {
  return arr.reduce((acc, x) => ((acc[x[key]] ||= []).push(x), acc), {});
}

export function liveCounter(startDate, now) {
  const elapsed = Math.max(0, now - new Date(`${startDate}T00:00:00`).getTime()),
    days = Math.floor(elapsed / 86400000),
    hours = Math.floor((elapsed % 86400000) / 3600000),
    minutes = Math.floor((elapsed % 3600000) / 60000),
    seconds = Math.floor((elapsed % 60000) / 1000);
  return { days, hours, minutes, seconds };
}

export function useClock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function authRedirectError() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const code = params.get('error_code'),
    description = params.get('error_description');
  if (!code && !description) return '';
  window.history.replaceState(
    {},
    document.title,
    window.location.pathname + window.location.search,
  );
  if (code === 'otp_expired' || /expired|invalid/i.test(description || ''))
    return 'This invitation link has expired or was already used. Ask the owner to send a fresh invitation, then open the newest email link once.';
  return (
    description ||
    'This invitation link could not be verified. Ask the owner to send a fresh invitation.'
  );
}

export function partnerAlert(preference, title, body, tag, quiet, setNotice) {
  const oldActivity =
    preference === 'activity-notifications' && localStorage.getItem('love-notifications') === 'on';
  if (localStorage.getItem(preference) !== 'on' && !oldActivity) return;
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    const options = {
      body,
      icon: import.meta.env.VITE_APP_VARIANT === 'second' ? '/icon-second.svg' : '/icon.svg',
      tag,
    };
    const fallback = () => {
      try {
        const note = new Notification(title, options);
        note.onclick = () => {
          window.focus();
          note.close();
        };
      } catch {}
    };
    if ('serviceWorker' in navigator)
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => (reg ? reg.showNotification(title, options) : fallback()))
        .catch(fallback);
    else fallback();
    return;
  }
  if (!document.hidden && !quiet) setNotice(`${title} · ${body}`);
}

export function activityCopy(record, partnerName) {
  const item = record.title?.trim() ? `“${record.title.trim()}”` : 'a little something';
  const copy = {
    memory: `saved ${item} in your memory book ♡`,
    song: `added ${item} to Our Songs ♡`,
    letter: 'wrote you an Open When letter ♡',
    journal: 'left a little note in your shared journal ♡',
    milestone: `added ${item} to your timeline ♡`,
    bucket: `added ${item} to your someday list ♡`,
    date: `planned ${item} for a date together ♡`,
    game: 'left a new game answer for you ♡',
    location: `saved ${item} to your love map ♡`,
    compliment: 'left you a sweet compliment ♡',
    mood: 'shared how they’re feeling ♡',
    question: 'left a question for your little world ♡',
    notification: `sent you a little love: ${record.title || 'thinking of you'} ♡`,
  };
  return `${partnerName} ${copy[record.kind] || `added ${item} to your shared world ♡`}`;
}

// Today's date where the person is (toISOString would give the UTC date).
export function localDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const dayNumber = () => Math.floor(Date.parse(localDate()) / 86400000);
