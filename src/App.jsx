import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  Heart,
  Menu,
  MessageCircle,
  Music,
  Settings,
  Sparkles,
  User,
} from 'lucide-react';
import { configured, passwordLink, supabase } from './supabase.js';
import { useSpaceData } from './hooks/useSpaceData.js';
import { NAV } from './lib/constants.js';
import { partnerAlert, activityCopy } from './lib/utils.js';
import { IconButton, Brand } from './components/ui.jsx';
import { Modal } from './components/Modal.jsx';
import { AuthGate, PasswordRecovery, SetupScreen } from './pages/AuthScreens.jsx';
import { Home } from './pages/Home.jsx';
import { Chat } from './pages/Chat.jsx';
import { Us } from './pages/Us.jsx';
import { Memories } from './pages/Memories.jsx';
import { Collection, SongSeed } from './pages/Collection.jsx';
import { Letters } from './pages/Letters.jsx';
import { Journal } from './pages/Journal.jsx';
import { PlayTogether } from './pages/PlayTogether.jsx';
import { Bucket } from './pages/Bucket.jsx';
import { LoveMap } from './pages/LoveMap.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

export default function App() {
  const [session, setSession] = useState(null),
    [loading, setLoading] = useState(true),
    [recovery, setRecovery] = useState(Boolean(passwordLink)),
    [view, setView] = useState('home'),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(''),
    [mobileNav, setMobileNav] = useState(false),
    [modal, setModal] = useState(null),
    [query, setQuery] = useState(''),
    [chatText, setChatText] = useState(''),
    [reply, setReply] = useState(null),
    [dark, setDark] = useState(() => localStorage.getItem('dark-theme') === 'on'),
    [installPrompt, setInstallPrompt] = useState(null),
    [onlineMembers, setOnlineMembers] = useState([]);
  const uid = session?.user?.id;
  const viewMeta = NAV.find((n) => n[0] === view) || NAV[0];
  const viewRef = React.useRef(view),
    activityChannelRef = React.useRef(null);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  const flash = useCallback((s) => {
    setNotice(s);
    setTimeout(() => setNotice(''), 3200);
  }, []);
  const {
    members,
    space,
    profiles,
    records,
    lockedLetters,
    answers,
    loadingData,
    messages,
    receipts,
    reactions,
    flags,
    total,
    hasEarlier,
    loadSpace,
    reloadChat,
    reloadRecords,
    showEarlier,
    reset,
  } = useSpaceData(flash);
  const profileOf = (id) => profiles.find((p) => p.user_id === id);
  const myMember = members.find((m) => m.user_id === uid);
  const myProfile = {
    ...myMember,
    ...profileOf(uid),
    // Until a nickname is saved, use the name the space was set up with.
    nickname: profileOf(uid)?.nickname || myMember?.display_name,
  };
  const partnerMember = members.find((m) => m.user_id !== uid);
  const partner = partnerMember && {
    ...partnerMember,
    display_name: profileOf(partnerMember.user_id)?.nickname || partnerMember.display_name,
  };
  const partnerNameRef = React.useRef('Your person');
  partnerNameRef.current = partner?.display_name || 'Your person';
  const partnerPresence = onlineMembers.find((item) => item.user_id === partner?.user_id);
  const partnerSection = NAV.find((item) => item[0] === partnerPresence?.section)?.[1] || 'away';
  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) await loadSpace(data.session.user);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s);
      if (s) setTimeout(() => loadSpace(s.user), 0);
      else reset();
    });
    return () => subscription.unsubscribe();
  }, [loadSpace, reset]);
  const spaceId = space?.id;
  useEffect(() => {
    if (!spaceId || !uid) return;
    const ch = supabase.channel(`space:${spaceId}`, { config: { private: true } });
    const listen = (table, event, handler, filtered = true) =>
      ch.on(
        'postgres_changes',
        { event, schema: 'public', table, ...(filtered && { filter: `space_id=eq.${spaceId}` }) },
        handler,
      );
    ch.on('presence', { event: 'sync' }, () =>
      setOnlineMembers(Object.values(ch.presenceState()).flat()),
    );
    listen('messages', 'INSERT', (payload) => {
      if (payload.new.sender_id !== uid)
        partnerAlert(
          'message-notifications',
          `A note from ${partnerNameRef.current} ♡`,
          'Your person sent you a message. Tap to read it.',
          `message-${payload.new.id}`,
          !document.hidden && viewRef.current === 'chat',
          setNotice,
        );
      reloadChat();
    });
    listen('messages', 'UPDATE', reloadChat);
    listen('records', 'INSERT', (payload) => {
      if (payload.new.created_by !== uid)
        partnerAlert(
          'activity-notifications',
          `A little update from ${partnerNameRef.current} ♡`,
          activityCopy(payload.new, partnerNameRef.current),
          `activity-${payload.new.id}`,
          false,
          setNotice,
        );
      reloadRecords();
    });
    listen('records', 'UPDATE', reloadRecords);
    // Deletes carry only the row's id, so a space_id filter would hide them.
    listen('messages', 'DELETE', reloadChat, false);
    listen('records', 'DELETE', reloadRecords, false);
    listen('message_receipts', '*', reloadChat, false);
    listen('message_reactions', '*', reloadChat, false);
    const reloadAll = () => loadSpace({ id: uid });
    listen('profiles', '*', reloadAll);
    listen('daily_answers', '*', reloadAll);
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        activityChannelRef.current = ch;
        ch.track({
          user_id: uid,
          section: viewRef.current,
          display_name: myProfile?.nickname || myProfile?.display_name || 'Your person',
        });
      }
    });
    return () => {
      activityChannelRef.current = null;
      setOnlineMembers([]);
      supabase.removeChannel(ch);
    };
  }, [spaceId, uid, loadSpace, reloadChat, reloadRecords]);
  useEffect(() => {
    activityChannelRef.current?.track({
      user_id: uid,
      section: view,
      display_name: myProfile?.nickname || myProfile?.display_name || 'Your person',
    });
  }, [uid, view, myProfile?.nickname, myProfile?.display_name]);
  useEffect(() => {
    const h = (e) => setInstallPrompt(e);
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  const dataBy = useCallback((kind) => records.filter((r) => r.kind === kind), [records]);
  async function refresh() {
    if (session?.user) await loadSpace(session.user);
  }
  async function createRecord(kind, title, body = '', data = {}, media_path = null) {
    if (!space) throw new Error('Your private space is not connected yet.');
    // The date picker gives local time without a zone, so convert it before saving.
    if (data.unlock_at) data = { ...data, unlock_at: new Date(data.unlock_at).toISOString() };
    const visible_at = data.unlock_at || new Date().toISOString();
    const { error } = await supabase.from('records').insert({
      space_id: space.id,
      kind,
      created_by: uid,
      title,
      body,
      data,
      media_path,
      visible_at,
    });
    if (error) throw error;
    await refresh();
  }
  async function saveProfile(values) {
    const { error } = await supabase.from('profiles').upsert({
      user_id: uid,
      space_id: space.id,
      ...values,
      birthday: values.birthday || null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    await refresh();
  }
  async function sendMessage(e) {
    e?.preventDefault();
    const body = chatText.trim();
    if (!body) return;
    setChatText('');
    setReply(null);
    const { error } = await supabase
      .from('messages')
      .insert({ space_id: space.id, sender_id: uid, body, reply_to: reply?.id || null });
    if (error) {
      setChatText(body);
      flash(error.message);
    } else await reloadChat();
  }
  async function setRecordFlag(record, flag, value) {
    const { error } = await supabase.rpc('set_record_flag', {
      target: record.id,
      flag,
      flag_value: value,
    });
    if (error) throw error;
    await reloadRecords();
  }
  async function uploadFile(file) {
    if (!file || !space) return null;
    if (file.size > 50 * 1024 * 1024) throw new Error('Please choose a file under 50 MB.');
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_'),
      path = `${space.id}/${uid}/${Date.now()}-${safe}`;
    const { error } = await supabase.storage
      .from('couple-private')
      .upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error;
    return path;
  }
  async function signed(path) {
    const { data, error } = await supabase.storage
      .from('couple-private')
      .createSignedUrl(path, 3600);
    if (error) throw error;
    return data.signedUrl;
  }
  async function action(fn, success) {
    setBusy(true);
    try {
      await fn();
      if (success) flash(success);
      setModal(null);
    } catch (e) {
      flash(e.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }
  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };
  if (loading)
    return (
      <div className="splash">
        <Heart fill="currentColor" />
        <span>Opening your little world…</span>
      </div>
    );
  if (!configured) return <SetupScreen />;
  if (!session)
    return (
      <AuthGate
        onReady={() =>
          supabase.auth.getSession().then(async ({ data }) => {
            setSession(data.session);
            await loadSpace(data.session.user);
          })
        }
      />
    );
  if (recovery)
    return (
      <PasswordRecovery invited={passwordLink === 'invite'} onComplete={() => setRecovery(false)} />
    );
  if (!members.length || !space)
    return (
      <div className="splash-shell">
        <div className="setup-card">
          <div className="brand-mark">
            <Heart fill="currentColor" />
          </div>
          <p className="eyebrow">PRIVATE INVITATION SPACE</p>
          <h1>{!members.length ? 'You’re signed in.' : 'One last setup step.'}</h1>
          <p>
            {!members.length
              ? 'This account has not been invited to your couple space. Ask the space owner to add this exact email address in Supabase, then sign in again. No relationship data is available to this account.'
              : 'Your space is not fully paired yet. Ask the owner to finish adding exactly two invited members in the README setup instructions.'}
          </p>
          <div className="account-chip">
            <User size={16} />
            {session.user.email}
          </div>
          <button className="primary-btn" onClick={refresh}>
            Check again <ArrowRight size={15} />
          </button>
          <button className="auth-link" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    );
  return (
    <div className={`app-frame ${dark ? 'dark' : ''}`}>
      <aside className={`side-panel ${mobileNav ? 'show' : ''}`}>
        <Brand />
        <div className="pair-card">
          <div className="pair-avatars">
            <span>{(myProfile?.nickname || 'A')[0]?.toUpperCase()}</span>
            <span>{(partner?.display_name || 'J')[0]?.toUpperCase()}</span>
          </div>
          <div>
            <b>
              {myProfile?.nickname || myProfile?.display_name || 'You'} &{' '}
              {partner?.display_name || 'Your person'}
            </b>
            <small>
              <i /> only you two
            </small>
          </div>
          <ChevronDown size={14} />
        </div>
        <div className="side-scroll">
          <p className="nav-heading">YOUR WORLD</p>
          {NAV.map(([id, label, Icon]) => (
            <button
              key={id}
              className={`nav-link ${view === id ? 'active' : ''}`}
              onClick={() => {
                setView(id);
                setMobileNav(false);
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
              {id === 'chat' && <i className="nav-unread" />}
            </button>
          ))}
        </div>
        <div className="side-footer">
          <div className="sidebar-quote">
            “In a world full of noise, you are my favourite quiet.”
          </div>
          <button className="user-profile" onClick={() => setView('settings')}>
            <span className="person-avatar">{(myProfile?.nickname || 'A')[0]?.toUpperCase()}</span>
            <span>
              <b>{myProfile?.nickname || 'Your profile'}</b>
              <small>Private to your space</small>
            </span>
            <Settings size={15} />
          </button>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <IconButton
            label="Open navigation"
            className="mobile-only"
            onClick={() => setMobileNav(!mobileNav)}
          >
            <Menu size={19} />
          </IconButton>
          <div className="breadcrumb">
            YOUR WORLD <span>/</span> <b>{viewMeta[1].toUpperCase()}</b>
          </div>
          <div className="presence-tracker" aria-label="Live section tracker">
            <span title={`${myProfile?.nickname || 'You'} are viewing ${viewMeta[1]}`}>
              <i className="online-dot" />
              {myProfile?.nickname || 'You'} · {viewMeta[1]}
            </span>
            <span
              title={
                partnerPresence
                  ? `${partner?.display_name || 'Your person'} is viewing ${partnerSection}`
                  : `${partner?.display_name || 'Your person'} is away`
              }
            >
              <i className={partnerPresence ? 'online-dot' : 'away-dot'} />
              {partner?.display_name || 'Your person'} · {partnerSection}
            </span>
          </div>
          <div className="top-tools">
            <span>
              {new Intl.DateTimeFormat(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              }).format(new Date())}
            </span>
            <IconButton label="Send a love ping" onClick={() => sendLove('Thinking of you')}>
              <Heart size={18} />
            </IconButton>
            <IconButton label="Settings" onClick={() => setView('settings')}>
              <span className="person-avatar mini">
                {(myProfile?.nickname || 'A')[0]?.toUpperCase()}
              </span>
            </IconButton>
          </div>
        </header>
        <section className="page-content">
          {(busy || loadingData) && <div className="busy-line" />}
          {renderView()}
        </section>
      </main>
      <nav className="bottom-nav">
        {[
          ['home', 'Home', Heart],
          ['chat', 'Chat', MessageCircle],
          ['memories', 'Memories', Camera],
          ['us', 'Us', Sparkles],
          ['settings', 'Settings', Settings],
        ].map(([id, label, Icon]) => (
          <button key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {modal && <Modal modal={modal} close={() => setModal(null)} busy={busy} action={action} />}
      {notice && (
        <div className="toast-msg" role="status">
          {notice}
        </div>
      )}
      {mobileNav && (
        <button
          className="nav-dismiss"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
    </div>
  );

  function sendLove(message) {
    action(
      () =>
        createRecord(
          'notification',
          message,
          `${myProfile?.nickname || 'Your person'} sent you a little love.`,
          { message },
        ),
      'A little love sent ♡',
    );
  }
  function openForm(spec) {
    setModal(spec);
  }
  function formRecord(kind, title, fields, submitLabel = 'Save to our world') {
    openForm({
      title,
      fields,
      submitLabel,
      onSubmit: async (vals) => {
        const file = vals.file ? await uploadFile(vals.file) : null;
        await createRecord(
          kind,
          vals.title || title,
          vals.body || '',
          { ...vals, file: undefined, media_type: vals.file?.type },
          file,
        );
        if (kind === 'bucket') await refresh();
      },
    });
  }
  function renderView() {
    switch (view) {
      case 'home':
        return (
          <Home
            space={space}
            profile={myProfile}
            partner={partner}
            records={records}
            messages={messages}
            messageCount={total}
            startChat={() => setView('chat')}
            go={setView}
            answerCount={answers.length}
            createRecord={createRecord}
            refresh={refresh}
            flash={flash}
            openForm={openForm}
            action={action}
            uid={uid}
          />
        );
      case 'chat':
        return (
          <Chat
            messages={messages}
            reactions={reactions}
            flags={flags}
            receipts={receipts}
            uid={uid}
            partner={partner}
            send={sendMessage}
            value={chatText}
            setValue={setChatText}
            reply={reply}
            setReply={setReply}
            space={space}
            uploadFile={uploadFile}
            signed={signed}
            flash={flash}
            query={query}
            setQuery={setQuery}
            reload={reloadChat}
            hasEarlier={hasEarlier}
            showEarlier={showEarlier}
          />
        );
      case 'us':
        return (
          <Us
            space={space}
            records={records}
            createRecord={createRecord}
            refresh={refresh}
            flash={flash}
            action={action}
            profile={myProfile}
            partner={partner}
            formRecord={formRecord}
            openForm={openForm}
            setView={setView}
            uid={uid}
          />
        );
      case 'memories':
        return (
          <Memories
            list={dataBy('memory')}
            formRecord={formRecord}
            signed={signed}
            action={action}
            setRecordFlag={setRecordFlag}
          />
        );
      case 'songs':
        return (
          <Collection
            title="Our songs"
            subtitle="The soundtrack to your story."
            icon={Music}
            kind="song"
            records={dataBy('song')}
            formRecord={formRecord}
            extra={<SongSeed />}
          />
        );
      case 'letters':
        return (
          <Letters
            list={dataBy('letter')}
            locked={lockedLetters}
            formRecord={formRecord}
            signed={signed}
          />
        );
      case 'journal':
        return (
          <Journal list={dataBy('journal')} formRecord={formRecord} uid={uid} action={action} />
        );
      case 'play':
        return (
          <PlayTogether
            dates={dataBy('date')}
            games={dataBy('game')}
            createRecord={createRecord}
            formRecord={formRecord}
            action={action}
            setRecordFlag={setRecordFlag}
            uid={uid}
          />
        );
      case 'bucket':
        return <Bucket list={dataBy('bucket')} formRecord={formRecord} action={action} />;
      case 'timeline':
        return (
          <Collection
            title="Our timeline"
            subtitle="The moments that made your story yours."
            icon={Heart}
            kind="milestone"
            records={dataBy('milestone')}
            formRecord={formRecord}
          />
        );
      case 'map':
        return <LoveMap list={dataBy('location')} formRecord={formRecord} />;
      case 'settings':
        return (
          <SettingsPage
            profile={myProfile}
            partner={partner}
            space={space}
            saveProfile={saveProfile}
            action={action}
            signOut={signOut}
            dark={dark}
            setDark={setDark}
            installPrompt={installPrompt}
          />
        );
      default:
        return (
          <Home
            space={space}
            profile={myProfile}
            partner={partner}
            records={records}
            messages={messages}
            messageCount={total}
            startChat={() => setView('chat')}
            go={setView}
            answerCount={answers.length}
            createRecord={createRecord}
            refresh={refresh}
            flash={flash}
            openForm={openForm}
            action={action}
            uid={uid}
          />
        );
    }
  }
}
