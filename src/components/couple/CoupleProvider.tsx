import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../lib/couple/client";
import { CoupleContext } from "../../lib/couple/context";
import type { Couple, CoupleMessage, CoupleSnapshot, LoveEvent } from "../../lib/couple/context";

export function CoupleProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [error, setError] = useState("");
  const [syncStatus, setSyncStatus] = useState("Connecting");
  const [snapshot, setSnapshot] = useState<CoupleSnapshot | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [messageCursor, setMessageCursor] = useState<{ created_at: string; id: string } | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      if (!session) { setSnapshot(null); setLoading(false); setMessageCursor(null); setMessagesLoading(false); }
    });
    void supabase.auth.getSession().then(({ data, error: authError }) => {
      if (!active) return;
      if (authError) setError(authError.message);
      setUser(data.session?.user ?? null);
      if (!data.session) setLoading(false);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !user) return;
    let active = true;
    let latestRequest = 0;
    let channel: ReturnType<typeof client.channel> | undefined;

    const refresh = async () => {
      const request = ++latestRequest;
      try {
        const coupleResult = await client.from("couples").select("*").or(`partner_a.eq.${user.id},partner_b.eq.${user.id}`).maybeSingle();
        if (coupleResult.error) throw coupleResult.error;
        if (!coupleResult.data) {
          if (active && request === latestRequest) setSnapshot(null);
          throw new Error("Your account has not been linked to your couple space yet.");
        }
        const couple = coupleResult.data as Couple;
        let messageQuery = client.from("couple_messages").select("*").eq("couple_id", couple.id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(21);
        if (messageCursor) {
          messageQuery = messageQuery.or(`created_at.lt.${messageCursor.created_at},and(created_at.eq.${messageCursor.created_at},id.lt.${messageCursor.id})`);
        }
        let eventQuery = client.from("love_events").select("id,actor_id,kind,created_at").eq("couple_id", couple.id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(20);
        if (couple.score_round) eventQuery = eventQuery.eq("round_id", couple.score_round);
        const [photos, messages, events, score] = await Promise.all([
          client.from("couple_photos").select("side,image").eq("couple_id", couple.id),
          messageQuery,
          eventQuery,
          client.rpc("couple_score", { target: couple.id }),
        ]);
        for (const result of [photos, messages, events, score]) if (result.error) throw result.error;
        if (!active || request !== latestRequest) return;
        setHasOlderMessages((messages.data?.length ?? 0) > 20);
        setSnapshot({ couple, photos: { left: photos.data?.find((photo) => photo.side === "left")?.image ?? null, right: photos.data?.find((photo) => photo.side === "right")?.image ?? null }, messages: (messages.data as CoupleMessage[]).slice(0, 20).reverse(), events: events.data as LoveEvent[], score: score.data as { good: number; bad: number } });
        setError("");
        if (!channel) {
          channel = client.channel(`couple-${couple.id}`);
          for (const table of ["couples", "couple_photos", "couple_messages", "love_events"]) {
            channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `${table === "couples" ? "id" : "couple_id"}=eq.${couple.id}` }, () => { void refresh(); });
          }
          channel.subscribe((status) => {
            if (!active) return;
            setSyncStatus(status === "SUBSCRIBED" ? "Live" : "Reconnecting · checking every 15s");
            if (status === "SUBSCRIBED") void refresh();
          });
        }
      } catch (failure) {
        if (active && request === latestRequest) setError(failure instanceof Error ? failure.message : "Couldn’t sync your space. Please retry.");
      } finally {
        if (active && request === latestRequest) { setLoading(false); setMessagesLoading(false); }
      }
    };

    refreshRef.current = refresh;
    void refresh();
    const interval = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    window.addEventListener("online", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      refreshRef.current = async () => {};
      window.clearInterval(interval);
      window.removeEventListener("online", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void client.removeChannel(channel);
    };
  }, [user, retryCount, messageCursor]);

  const requireSpace = () => {
    if (!supabase || !user || !snapshot) throw new Error("Please sign in to your couple space.");
    if (!navigator.onLine) throw new Error("You’re offline. Reconnect before sending changes.");
    return { client: supabase, coupleId: snapshot.couple.id, userId: user.id };
  };

  const sendMessage = async (id: string, body: string) => {
    const { client, coupleId, userId } = requireSpace();
    const result = await client.from("couple_messages").insert({ id, couple_id: coupleId, sender_id: userId, body: body.trim() });
    if (result.error && result.error.code !== "23505") throw new Error(result.error.message);
    await refreshRef.current();
    if (messageCursor) { setMessagesLoading(true); setMessageCursor(null); }
  };
  const editMessage = async (id: string, body: string, editedAt: string | null) => {
    const { client } = requireSpace();
    const result = await client.rpc("edit_couple_message", { message_id: id, new_body: body.trim(), expected_edited_at: editedAt });
    if (result.error) throw new Error(result.error.message);
    await refreshRef.current();
  };
  const deleteMessage = async (id: string) => {
    const { client } = requireSpace();
    const result = await client.rpc("delete_couple_message", { message_id: id });
    if (result.error) throw new Error(result.error.message);
    await refreshRef.current();
  };
  const loadOlderMessages = () => {
    const oldest = snapshot?.messages[0];
    if (!oldest || !hasOlderMessages || messagesLoading) return;
    setMessagesLoading(true);
    setMessageCursor({ created_at: oldest.created_at, id: oldest.id });
  };
  const showLatestMessages = () => {
    if (!messageCursor || messagesLoading) return;
    setMessagesLoading(true);
    setMessageCursor(null);
  };
  const addScore = async (kind: "love" | "pout") => {
    const { client, coupleId, userId } = requireSpace();
    const result = await client.from("love_events").insert({ id: crypto.randomUUID(), couple_id: coupleId, actor_id: userId, kind });
    if (result.error) throw new Error(result.error.message);
    await refreshRef.current();
  };
  const savePhoto = async (side: "left" | "right", image: string) => {
    const { client, coupleId, userId } = requireSpace();
    const result = await client.from("couple_photos").upsert({ couple_id: coupleId, side, image, updated_by: userId, updated_at: new Date().toISOString() });
    if (result.error) throw new Error(result.error.message);
    await refreshRef.current();
  };
  const resetScore = async () => {
    const { client, coupleId } = requireSpace();
    const result = await client.rpc("reset_couple_score", { target: coupleId });
    if (result.error) throw new Error(result.error.code === "PGRST202" ? "Shared reset is not enabled yet. Please apply the score-reset database update." : result.error.message);
    await refreshRef.current();
  };
  const saveStory = async (date: string, title: string) => {
    const { client, coupleId } = requireSpace();
    const result = await client.rpc("update_couple_story", { target: coupleId, new_date: date, new_title: title });
    if (result.error) throw new Error(result.error.message);
    await refreshRef.current();
  };
  const signOut = async () => {
    const result = await supabase?.auth.signOut();
    if (result?.error) throw new Error(result.error.message);
    setSnapshot(null);
    setUser(null);
  };

  return <CoupleContext.Provider value={{ configured: !!supabase, user, loading, error, syncStatus, snapshot, retry: () => setRetryCount((value) => value + 1), signOut, sendMessage, editMessage, deleteMessage, loadOlderMessages, showLatestMessages, viewingHistory: !!messageCursor, messagesLoading, hasOlderMessages, addScore, resetScore, savePhoto, saveStory }}>{children}</CoupleContext.Provider>;
}
