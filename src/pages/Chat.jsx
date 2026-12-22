import React, { useEffect, useState } from 'react';
import {
  CheckCheck,
  ImagePlus,
  LockKeyhole,
  Mic,
  MoreHorizontal,
  Pin,
  Search,
  Send,
  Shield,
  Star,
  X,
} from 'lucide-react';
import { supabase } from '../supabase.js';
import { linkify } from '../lib/linkify.jsx';
import { Header } from '../components/ui.jsx';
import { Media } from '../components/Media.jsx';

export function Chat({
  messages,
  reactions,
  flags,
  receipts,
  uid,
  partner,
  send,
  value,
  setValue,
  reply,
  setReply,
  space,
  uploadFile,
  signed,
  flash,
  query,
  setQuery,
  reload,
  hasEarlier,
  showEarlier,
}) {
  const ref = React.useRef(null),
    file = React.useRef(null),
    [searchOpen, setSearchOpen] = useState(false),
    [online, setOnline] = useState(false),
    [typing, setTyping] = useState(false),
    [recording, setRecording] = useState(false),
    mediaRecorder = React.useRef(null),
    typingTimer = React.useRef(null),
    channelRef = React.useRef(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' });
  }, [messages.at(-1)?.id]);
  useEffect(() => {
    const channel = supabase
      .channel(`space-presence:${space.id}`, { config: { private: true, presence: { key: uid } } })
      .on('presence', { event: 'sync' }, () =>
        setOnline(Object.keys(channel.presenceState()).some((k) => k !== uid)),
      )
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.user_id !== uid) {
          setTyping(Boolean(payload.typing));
          clearTimeout(typingTimer.current);
          typingTimer.current = setTimeout(() => setTyping(false), 2500);
        }
      })
      .subscribe(async (s) => {
        if (s === 'SUBSCRIBED') await channel.track({ online_at: new Date().toISOString() });
      });
    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [space.id, uid]);
  useEffect(() => {
    const unseen = messages.filter((m) => m.sender_id !== uid && !receipts[m.id]);
    if (unseen.length)
      supabase
        .from('message_receipts')
        .upsert(
          unseen.map((m) => ({
            message_id: m.id,
            user_id: uid,
            read_at: new Date().toISOString(),
          })),
          { onConflict: 'message_id,user_id' },
        )
        .then(({ error }) => {
          if (!error) reload();
        });
  }, [messages, uid]);
  async function upload(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const path = await uploadFile(f);
      const { error } = await supabase.from('messages').insert({
        space_id: space.id,
        sender_id: uid,
        body: f.name,
        media_path: path,
        media_type: f.type,
      });
      if (error) throw error;
      await reload();
      flash('Private media shared ♡');
    } catch (err) {
      flash(err.message);
    }
    e.target.value = '';
  }
  async function recordVoice() {
    if (recording) {
      mediaRecorder.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      mediaRecorder.current = rec;
      const chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        try {
          // Drop ";codecs=…" so the type matches the storage bucket's allowed list.
          const type = (rec.mimeType || 'audio/webm').split(';')[0];
          const extension = type === 'audio/mp4' ? 'm4a' : type.split('/')[1];
          const file = new File(chunks, `voice-note-${Date.now()}.${extension}`, { type });
          const path = await uploadFile(file);
          const { error } = await supabase.from('messages').insert({
            space_id: space.id,
            sender_id: uid,
            body: 'Voice note',
            media_path: path,
            media_type: file.type,
          });
          if (error) throw error;
          await reload();
          flash('Voice note shared ♡');
        } catch (err) {
          flash(err.message);
        }
      };
      rec.start();
      setRecording(true);
    } catch {
      flash('Allow microphone access in your browser to record a voice note.');
    }
  }
  async function react(m, emoji) {
    const exists = (reactions[m.id] || []).find((r) => r.user_id === uid && r.emoji === emoji);
    const query = exists
      ? supabase.from('message_reactions').delete().eq('id', exists.id)
      : supabase.from('message_reactions').insert({ message_id: m.id, user_id: uid, emoji });
    const { error } = await query;
    if (error) flash(error.message);
    else reload();
  }
  async function edit(m) {
    const next = window.prompt('Edit your message', m.body);
    if (next === null) return;
    const { error } = await supabase
      .from('messages')
      .update({ body: next, edited_at: new Date().toISOString() })
      .eq('id', m.id);
    if (error) flash(error.message);
    else reload();
  }
  async function remove(m) {
    if (!window.confirm('Delete this message for both of you?')) return;
    const { error } = await supabase.from('messages').delete().eq('id', m.id);
    if (error) flash(error.message);
    else reload();
  }
  async function flag(m, key) {
    const old = flags[m.id];
    const val = {
      message_id: m.id,
      user_id: uid,
      pinned: key === 'pinned' ? !old?.pinned : !!old?.pinned,
      starred: key === 'starred' ? !old?.starred : !!old?.starred,
    };
    const { error } = await supabase.from('message_flags').upsert(val);
    if (error) flash(error.message);
    else reload();
  }
  function typingEvent(text) {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: uid, typing: Boolean(text) },
    });
  }
  const filtered = messages.filter(
    (m) => !query || m.body.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <Header
        eyebrow="JUST THE TWO OF YOU"
        title="Your conversation"
        subtitle="A little space for the everyday and the everything."
        right={
          <div className="chat-toolbar">
            <button onClick={() => setSearchOpen(!searchOpen)}>
              <Search size={16} />
            </button>
            <button onClick={() => flash('This chat is private to your paired accounts.')}>
              <Shield size={16} />
            </button>
          </div>
        }
      />
      <div className="chat-layout">
        <aside className="chat-aside">
          <h2>Messages</h2>
          {searchOpen && (
            <input
              className="search-box"
              placeholder="Search this conversation"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <div className="contact-tile">
            <span className="person-avatar">{(partner?.display_name || 'J')[0]}</span>
            <div>
              <b>{partner?.display_name || 'Your person'}</b>
              <small className={online ? 'is-online' : ''}>
                ● &nbsp;{online ? 'Online now' : 'Your private space'}
              </small>
            </div>
          </div>
          <div className="aside-label">PINNED BETWEEN YOU</div>
          {messages
            .filter((m) => flags[m.id]?.pinned)
            .slice(-3)
            .reverse()
            .map((m) => (
              <button
                className="pinned-message"
                key={m.id}
                onClick={() =>
                  ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' })
                }
              >
                <Pin size={13} />
                {m.body}
              </button>
            ))}
          <div className="aside-privacy">
            <LockKeyhole size={15} />
            <span>Only your two invited accounts can read this conversation.</span>
          </div>
        </aside>
        <div className="chat-main">
          <div className="chat-heading">
            <span className="person-avatar">{(partner?.display_name || 'J')[0]}</span>
            <div>
              <b>{partner?.display_name || 'Your person'}</b>
              <small className={online ? 'is-online' : ''}>
                {online ? 'Online' : 'Just the two of you'}
              </small>
            </div>
            <button className="more-button" onClick={() => setSearchOpen(!searchOpen)}>
              <MoreHorizontal />
            </button>
          </div>
          <div className="message-stream" ref={ref}>
            <div className="date-separator">YOUR PRIVATE CONVERSATION</div>
            {hasEarlier && (
              <button type="button" className="text-link earlier-link" onClick={showEarlier}>
                SHOW EARLIER MESSAGES
              </button>
            )}
            {filtered.map((m, i) => {
              const own = m.sender_id === uid,
                rs = reactions[m.id] || [],
                rp = messages.find((x) => x.id === m.reply_to);
              return (
                <article className={`message-row ${own ? 'own' : ''}`} key={m.id}>
                  <div className={`message-bubble ${own ? 'mine' : 'theirs'}`}>
                    {rp && <div className="reply-quote">{rp.body}</div>}
                    {m.media_path && (
                      <Media path={m.media_path} type={m.media_type} signed={signed} />
                    )}
                    <p>{linkify(m.body)}</p>
                    {m.edited_at && <em>edited</em>}
                    <small>
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                      {own && (
                        <>
                          {receipts[m.id]?.user_id === partner?.user_id ? ' · Seen' : ' · Sent'}{' '}
                          <CheckCheck size={12} />
                        </>
                      )}
                    </small>
                    <div className="message-actions">
                      <button title="Reply" onClick={() => setReply(m)}>
                        ↩
                      </button>
                      <button
                        title="React"
                        onClick={() => {
                          const emoji = window.prompt(
                            'Choose a reaction: ❤️ 😂 😭 🥹 😘 🫂 👍',
                            '❤️',
                          );
                          if (emoji) react(m, emoji);
                        }}
                      >
                        ♡
                      </button>
                      <button title="Pin" onClick={() => flag(m, 'pinned')}>
                        ⌖
                      </button>
                      <button title="Save" onClick={() => flag(m, 'starred')}>
                        ☆
                      </button>
                      <button
                        title="More"
                        onClick={() => {
                          const c = window.prompt('Type: copy, edit, or delete', 'copy');
                          if (c === 'copy') navigator.clipboard?.writeText(m.body);
                          if (c === 'edit' && own) edit(m);
                          if (c === 'delete' && own) remove(m);
                        }}
                      >
                        ···
                      </button>
                    </div>
                  </div>
                  {rs.length > 0 && (
                    <div className={`reaction-chips ${own ? 'align-right' : ''}`}>
                      {rs.map((r) => (
                        <button key={r.id} onClick={() => react(m, r.emoji)}>
                          {r.emoji} {rs.filter((x) => x.emoji === r.emoji).length}
                        </button>
                      ))}
                    </div>
                  )}
                  {flags[m.id]?.starred && (
                    <span className="saved-indicator">
                      <Star size={10} fill="currentColor" /> saved
                    </span>
                  )}
                </article>
              );
            })}
            {typing && (
              <span className="typing">{partner?.display_name || 'Your person'} is typing…</span>
            )}
            {!filtered.length && (
              <p className="stream-empty">
                {query
                  ? 'No messages match your search.'
                  : 'Your conversation starts here. Send the first hello.'}
              </p>
            )}
          </div>
          <form className="composer" onSubmit={send}>
            {reply && (
              <div className="replying">
                <span>Replying to: {reply.body}</span>
                <button type="button" onClick={() => setReply(null)}>
                  <X size={14} />
                </button>
              </div>
            )}
            <input
              ref={file}
              type="file"
              hidden
              accept="image/*,video/mp4,audio/*"
              onChange={upload}
            />
            <button
              type="button"
              onClick={() => file.current?.click()}
              title="Share a private photo, video, GIF, or sticker"
            >
              <ImagePlus size={18} />
            </button>
            <button
              type="button"
              className={recording ? 'recording' : ''}
              onClick={recordVoice}
              title={recording ? 'Stop voice note' : 'Record a private voice note'}
            >
              <Mic size={17} />
            </button>
            <input
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                typingEvent(e.target.value);
              }}
              placeholder="Write something lovely…"
            />
            <button type="button" title="Add a heart" onClick={() => setValue(value + ' ♡')}>
              ♡
            </button>
            <button type="submit" className="send-btn" disabled={!value.trim()}>
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
