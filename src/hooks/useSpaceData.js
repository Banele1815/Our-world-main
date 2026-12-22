import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase.js';
import { fetchByIds, fetchRows } from '../lib/fetch.js';
import { groupBy, localDate } from '../lib/utils.js';

const PAGE = 250;
const EMPTY_CHAT = { messages: [], receipts: {}, reactions: {}, flags: {}, total: 0 };

// Loads and holds everything stored for the couple's space.
export function useSpaceData(flash) {
  const [members, setMembers] = useState([]),
    [space, setSpace] = useState(null),
    [profiles, setProfiles] = useState([]),
    [records, setRecords] = useState([]),
    [lockedLetters, setLockedLetters] = useState([]),
    [chat, setChat] = useState(EMPTY_CHAT),
    [answers, setAnswers] = useState([]),
    [loadingData, setLoadingData] = useState(false);
  const spaceId = useRef(null),
    userId = useRef(null),
    limit = useRef(PAGE),
    chatRequest = useRef(0),
    recordsRequest = useRef(0);

  // The newest messages, plus the receipts, reactions and flags that belong to them.
  const reloadChat = useCallback(async () => {
    const sp = spaceId.current;
    if (!sp) return;
    const request = ++chatRequest.current;
    try {
      const [newestFirst, counted] = await Promise.all([
        fetchRows(
          () =>
            supabase
              .from('messages')
              .select('*')
              .eq('space_id', sp)
              .order('created_at', { ascending: false })
              .order('id'),
          limit.current,
        ),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('space_id', sp),
      ]);
      const messages = newestFirst.reverse();
      const ids = messages.map((m) => m.id);
      const [receipts, reactions, flags] = await Promise.all([
        fetchByIds('message_receipts', 'message_id', ids),
        fetchByIds('message_reactions', 'message_id', ids),
        fetchByIds('message_flags', 'message_id', ids),
      ]);
      // A newer request or a sign-out makes this result stale.
      if (request !== chatRequest.current) return;
      setChat({
        messages,
        total: counted.count ?? messages.length,
        receipts: Object.fromEntries(receipts.map((x) => [x.message_id, x])),
        reactions: groupBy(reactions, 'message_id'),
        flags: Object.fromEntries(
          flags.filter((x) => x.user_id === userId.current).map((x) => [x.message_id, x]),
        ),
      });
    } catch (e) {
      flash(e.message);
    }
  }, [flash]);

  const reloadRecords = useCallback(async () => {
    const sp = spaceId.current;
    if (!sp) return;
    const request = ++recordsRequest.current;
    try {
      const [rows, locked] = await Promise.all([
        fetchRows(() =>
          supabase
            .from('records')
            .select('*')
            .eq('space_id', sp)
            .order('created_at', { ascending: false })
            .order('id'),
        ),
        supabase.rpc('locked_letters', { target: sp }),
      ]);
      if (locked.error) throw locked.error;
      if (request !== recordsRequest.current) return;
      setRecords(rows);
      setLockedLetters(locked.data);
    } catch (e) {
      flash(e.message);
    }
  }, [flash]);

  const reset = useCallback(() => {
    spaceId.current = null;
    userId.current = null;
    limit.current = PAGE;
    chatRequest.current++;
    recordsRequest.current++;
    setMembers([]);
    setSpace(null);
    setProfiles([]);
    setRecords([]);
    setLockedLetters([]);
    setChat(EMPTY_CHAT);
    setAnswers([]);
  }, []);

  const loadSpace = useCallback(
    async (user) => {
      if (!user) return;
      setLoadingData(true);
      userId.current = user.id;
      try {
        const { data: mine, error } = await supabase
          .from('space_members')
          .select('*')
          .eq('user_id', user.id);
        if (error) throw error;
        if (mine.length !== 1) {
          setMembers(mine);
          setSpace(null);
          return;
        }
        const sp = mine[0].space_id;
        const { data: pair, error: pairError } = await supabase
          .from('space_members')
          .select('*')
          .eq('space_id', sp);
        if (pairError) throw pairError;
        setMembers(pair);
        if (pair.length !== 2) {
          setSpace(null);
          return;
        }
        spaceId.current = sp;
        const [s, p, a] = await Promise.all([
          supabase.from('spaces').select('*').eq('id', sp).single(),
          supabase.from('profiles').select('*').eq('space_id', sp),
          supabase
            .from('daily_answers')
            .select('*')
            .eq('space_id', sp)
            .eq('question_date', localDate()),
          reloadChat(),
          reloadRecords(),
        ]);
        if (s.error) throw s.error;
        setSpace(s.data);
        setProfiles(p.data || []);
        setAnswers(a.data || []);
      } catch (e) {
        flash(e.message);
      } finally {
        setLoadingData(false);
      }
    },
    [flash, reloadChat, reloadRecords],
  );

  const showEarlier = useCallback(() => {
    limit.current += PAGE;
    return reloadChat();
  }, [reloadChat]);

  // Reload when the next timed letter or journal entry unlocks.
  useEffect(() => {
    const now = Date.now();
    const times = [
      ...lockedLetters.map((r) => Date.parse(r.visible_at)),
      ...records.map((r) => Date.parse(r.visible_at)),
    ].filter((t) => t > now);
    if (!times.length) return;
    const delay = Math.min(Math.min(...times) - now + 1000, 2 ** 31 - 1);
    const timer = setTimeout(reloadRecords, delay);
    return () => clearTimeout(timer);
  }, [records, lockedLetters, reloadRecords]);

  return {
    members,
    space,
    profiles,
    records,
    lockedLetters,
    answers,
    loadingData,
    ...chat,
    hasEarlier: chat.total > chat.messages.length,
    loadSpace,
    reloadChat,
    reloadRecords,
    showEarlier,
    reset,
  };
}
