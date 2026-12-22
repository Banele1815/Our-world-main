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
import { configured, supabase } from './supabase.js';
import { NAV } from './lib/constants.js';
import { groupBy, partnerAlert, activityCopy } from './lib/utils.js';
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
    [recovery, setRecovery] = useState(false),
    [profile, setProfile] = useState(null),
    [space, setSpace] = useState(null),
    [members, setMembers] = useState([]),
    [view, setView] = useState('home'),
    [records, setRecords] = useState([]),
    [messages, setMessages] = useState([]),
    [reactions, setReactions] = useState({}),
    [flags, setFlags] = useState({}),
    [receipts, setReceipts] = useState({}),
    [answers, setAnswers] = useState([]),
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
  const partner = members.find((m) => m.user_id !== uid);
  const myProfile = { ...(members.find((m) => m.user_id === uid) || {}), ...(profile || {}) };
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
  const partnerPresence = onlineMembers.find((item) => item.user_id === partner?.user_id);
  const partnerSection = NAV.find((item) => item[0] === partnerPresence?.section)?.[1] || 'away';
  const loadSpace = useCallback(
    async (user) => {
      if (!user) return;
      setBusy(true);
      const { data: mine, error: me } = await supabase
        .from('space_members')
        .select('*')
        .eq('user_id', user.id);
      if (me) {
        flash(me.message);
        setBusy(false);
        return;
      }
      if (!mine?.length) {
        setMembers([]);
        setSpace(null);
        setProfile(null);
        setBusy(false);
        return;
      }
      if (mine.length !== 1) {
        setMembers(mine);
        setSpace(null);
        setBusy(false);
        return;
      }
      const sp = mine[0].space_id;
      const { data: m, error: pairError } = await supabase
        .from('space_members')
        .select('*')
        .eq('space_id', sp);
      if (pairError) {
        flash(pairError.message);
        setBusy(false);
        return;
      }
      if (m?.length !== 2) {
        setMembers(m || mine);
        setSpace(null);
        setBusy(false);
        return;
      }
      const [s, p, r, msg, a, rc] = await Promise.all([
        supabase.from('spaces').select('*').eq('id', sp).single(),
        supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase
          .from('records')
          .select('*')
          .eq('space_id', sp)
          .order('created_at', { ascending: false }),
        supabase
          .from('messages')
          .select('*')
          .eq('space_id', sp)
          .order('created_at', { ascending: true })
          .limit(250),
        supabase
          .from('daily_answers')
          .select('*')
          .eq('space_id', sp)
          .eq('question_date', new Date().toISOString().slice(0, 10)),
        supabase.from('message_receipts').select('*'),
      ]);
      if (s.error) flash(s.error.message);
      setMembers(m);
      setSpace(s.data);
      setProfile(p.data);
      setRecords(r.data || []);
      setMessages(msg.data || []);
      setAnswers(a.data || []);
      setReceipts(Object.fromEntries((rc.data || []).map((x) => [x.message_id, x])));
      setBusy(false);
    },
    [flash],
  );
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
      else {
        setSpace(null);
        setMembers([]);
        setRecords([]);
        setMessages([]);
      }
    });
    return () => subscription.unsubscribe();
  }, [loadSpace]);
  useEffect(() => {
    if (!space || !uid) return;
    const partnerName = partner?.display_name || 'Your person';
    const ch = supabase
      .channel(`space:${space.id}`, { config: { private: true } })
      .on('presence', { event: 'sync' }, () =>
        setOnlineMembers(Object.values(ch.presenceState()).flat()),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `space_id=eq.${space.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new?.sender_id !== uid)
            partnerAlert(
              'message-notifications',
              `A note from ${partnerName} ♡`,
              'Your person sent you a message. Tap to read it.',
              `message-${payload.new.id}`,
              !document.hidden && viewRef.current === 'chat',
              setNotice,
            );
          return supabase
            .from('messages')
            .select('*')
            .eq('space_id', space.id)
            .order('created_at', { ascending: true })
            .limit(250)
            .then(({ data }) => setMessages(data || []));
        },
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_receipts' }, () =>
        supabase
          .from('message_receipts')
          .select('*')
          .then(({ data }) =>
            setReceipts(Object.fromEntries((data || []).map((x) => [x.message_id, x]))),
          ),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'records', filter: `space_id=eq.${space.id}` },
        async (payload) => {
          const { data } = await supabase
            .from('records')
            .select('*')
            .eq('space_id', space.id)
            .order('created_at', { ascending: false });
          setRecords(data || []);
          const n = payload.new;
          if (payload.eventType === 'INSERT' && n?.created_by !== uid)
            partnerAlert(
              'activity-notifications',
              `A little update from ${partnerName} ♡`,
              activityCopy(n, partnerName),
              `activity-${n.id}`,
              false,
              setNotice,
            );
        },
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, () =>
        reloadReactions(),
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          activityChannelRef.current = ch;
          ch.track({
            user_id: uid,
            section: viewRef.current,
            display_name: myProfile?.nickname || myProfile?.display_name || 'Your person',
          });
        }
      });
    async function reloadReactions() {
      const ids = messages.map((m) => m.id);
      if (!ids.length) return;
      const { data } = await supabase.from('message_reactions').select('*').in('message_id', ids);
      setReactions(groupBy(data || [], 'message_id'));
    }
    return () => {
      activityChannelRef.current = null;
      setOnlineMembers([]);
      supabase.removeChannel(ch);
    };
  }, [space, uid, partner?.display_name]);
  useEffect(() => {
    activityChannelRef.current?.track({
      user_id: uid,
      section: view,
      display_name: myProfile?.nickname || myProfile?.display_name || 'Your person',
    });
  }, [uid, view, myProfile?.nickname, myProfile?.display_name]);
  useEffect(() => {
    if (!messages.length) return;
    supabase
      .from('message_reactions')
      .select('*')
      .in(
        'message_id',
        messages.map((m) => m.id),
      )
      .then(({ data }) => setReactions(groupBy(data || [], 'message_id')));
    supabase
      .from('message_flags')
      .select('*')
      .eq('user_id', uid)
      .then(({ data }) => setFlags(Object.fromEntries((data || []).map((x) => [x.message_id, x]))));
  }, [messages, uid]);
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
    const visible_at = data.unlock_at || data.visible_at || new Date().toISOString();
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
    }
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
  if (recovery) return <PasswordRecovery onComplete={() => setRecovery(false)} />;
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
          {busy && <div className="busy-line" />}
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
          { ...vals, file: undefined },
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
            refresh={refresh}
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
            uploadFile={uploadFile}
            createRecord={createRecord}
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
          <Letters list={dataBy('letter')} formRecord={formRecord} signed={signed} uid={uid} />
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
            openForm={openForm}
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
