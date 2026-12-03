import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, usesBackendRelay } from "../../lib/couple/client";
import { CoupleContext } from "../../lib/couple/context";
import type { CoupleMessage, CoupleSnapshot } from "../../lib/couple/context";
import { authStorageKey, clearOfflineSnapshot, loadOfflineSnapshot, readStoredUser, saveOfflineSnapshot } from "../../lib/couple/offline";
import { withConnectionDeadline } from "../../lib/couple/connection";
import { AccessUnavailableError, fetchCoupleSnapshot } from "../../lib/couple/sync";
import { acknowledgeMessages, mergeMessageSnapshot } from "../../lib/couple/receipts";
import { useActivity } from "../../lib/couple/useActivity";
import { clearPushBinding, disablePush } from "../../lib/couple/push";

export function CoupleProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => supabase ? readStoredUser() : null);
  const [loading, setLoading] = useState(!!supabase);
  const [error, setError] = useState("");
  const [syncStatus, setSyncStatus] = useState("Connecting");
  const [readOnly, setReadOnly] = useState(!!supabase);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cacheWarning, setCacheWarning] = useState("");
  const [snapshot, setSnapshot] = useState<CoupleSnapshot | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [messageCursor, setMessageCursor] = useState<{ created_at: string; id: string } | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});
  const identityRef = useRef(user);
  const signedOutRef = useRef(false);
  const { partnerActivity, activityStatus } = useActivity(user?.id, snapshot?.couple.id, !readOnly && !!snapshot);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const deadline = window.setTimeout(() => {
      if (!active) return;
      setLoading(false);
      setSyncStatus("Offline · saved copy");
      setError("Our shared space isn’t reachable. Check your connection or VPN, then retry.");
    }, 10000);
    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        signedOutRef.current = true;
        const oldId = identityRef.current?.id;
        identityRef.current = null;
        if (oldId) {
          void clearOfflineSnapshot(oldId);
          void disablePush(oldId).catch(() => {});
        }
        setUser(null);
        setSnapshot(null);
        setReadOnly(true);
        setLoading(false);
        setMessageCursor(null);
        window.clearTimeout(deadline);
        return;
      }
      if (session && (!signedOutRef.current || event === "SIGNED_IN")) {
        signedOutRef.current = false;
        if (identityRef.current?.id !== session.user.id) {
          setSnapshot(null);
          setLastSyncedAt(null);
          setReadOnly(true);
          setMessageCursor(null);
        }
        identityRef.current = session.user;
        setUser((previous) => previous?.id === session.user.id ? previous : session.user);
        window.clearTimeout(deadline);
      } else if (!identityRef.current) {
        setLoading(false);
        window.clearTimeout(deadline);
      }
    });
    void client.auth.getSession().then(({ data, error: authError }) => {
      if (!active || signedOutRef.current) return;
      window.clearTimeout(deadline);
      if (data.session) {
        if (identityRef.current?.id !== data.session.user.id) {
          setSnapshot(null);
          setLastSyncedAt(null);
          setReadOnly(true);
          setMessageCursor(null);
        }
        identityRef.current = data.session.user;
        setUser((previous) => previous?.id === data.session!.user.id ? previous : data.session!.user);
      } else {
        setLoading(false);
        if (authError) {
          setReadOnly(true);
          setError("Can’t reach your account right now. Check your connection or VPN and retry.");
        }
      }
    }).catch(() => {
      if (!active) return;
      window.clearTimeout(deadline);
      setLoading(false);
      setError("Can’t reach your account right now. Check your connection or VPN and retry.");
    });
    return () => { active = false; window.clearTimeout(deadline); listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !user) return;
    let active = true;
    let latestRequest = 0;
    let cacheAllowed = true;
    let receivedLiveData = false;
    let refreshing = false;
    let refreshAgain = false;
    let channelSubscribed = false;
    let channel: ReturnType<typeof client.channel> | undefined;

    if (!messageCursor) {
      void loadOfflineSnapshot(user.id).then((saved) => {
        if (!active || !saved || !cacheAllowed || receivedLiveData || signedOutRef.current) return;
        setSnapshot(saved.snapshot);
        setLastSyncedAt(saved.savedAt);
        setLoading(false);
      });
    }

    const refresh = async (): Promise<void> => {
      if (refreshing) { refreshAgain = true; return; }
      refreshing = true;
      const request = ++latestRequest;
      try {
        if (!navigator.onLine) throw new Error("You’re offline. Your saved memories are still here.");
        const result = await withConnectionDeadline((signal) => fetchCoupleSnapshot(client, user.id, messageCursor, signal));
        if (!active || request !== latestRequest || signedOutRef.current) return;
        receivedLiveData = true;
        const savedAt = new Date().toISOString();
        setHasOlderMessages(result.hasOlderMessages);
        setSnapshot((previous) => previous?.couple.id === result.snapshot.couple.id ? { ...result.snapshot, messages: mergeMessageSnapshot(result.snapshot.messages, previous.messages) } : result.snapshot);
        setLastSyncedAt(savedAt);
        setReadOnly(false);
        setSyncStatus(channelSubscribed ? "Live" : usesBackendRelay ? "Connected · secure relay" : "Connected");
        setError("");
        void acknowledgeMessages(client, result.snapshot.couple.id, user.id, result.snapshot.messages, false).catch(() => {});
        if (!usesBackendRelay && !channel) {
          channel = client.channel("couple-" + result.snapshot.couple.id);
          for (const table of ["couples", "couple_photos", "couple_messages", "love_events"]) {
            channel.on("postgres_changes", { event: "*", schema: "public", table, filter: (table === "couples" ? "id" : "couple_id") + "=eq." + result.snapshot.couple.id }, (payload) => {
              if (!active || signedOutRef.current) return;
              if (table === "couple_messages" && payload.eventType === "UPDATE") {
                const message = payload.new as CoupleMessage & { couple_id: string };
                if (message.couple_id !== result.snapshot.couple.id) return;
                setSnapshot((previous) => {
                  if (!previous || previous.couple.id !== message.couple_id || !previous.messages.some((entry) => entry.id === message.id)) return previous;
                  return { ...previous, messages: previous.messages.map((entry) => entry.id === message.id ? mergeMessageSnapshot([message], [entry])[0] : entry) };
                });
                setLastSyncedAt(new Date().toISOString());
                return;
              }
              void refresh();
            });
          }
          channel.subscribe((status) => {
            if (!active) return;
            channelSubscribed = status === "SUBSCRIBED";
            if (channelSubscribed) void refresh();
          });
        }
      } catch (failure) {
        if (!active || request !== latestRequest) return;
        setReadOnly(true);
        setSyncStatus("Offline · saved copy");
        setError(failure instanceof Error ? failure.message : "Our shared space isn’t reachable. Check your connection or VPN and retry.");
        if (failure instanceof AccessUnavailableError) {
          cacheAllowed = false;
          setSnapshot(null);
          setLastSyncedAt(null);
          void clearOfflineSnapshot(user.id);
        }
      } finally {
        refreshing = false;
        if (active && request === latestRequest) { setLoading(false); setMessagesLoading(false); }
        if (active && refreshAgain) { refreshAgain = false; void refresh(); }
      }
    };

    refreshRef.current = refresh;
    void refresh();
    const interval = window.setInterval(() => { if (!document.hidden) void refresh(); }, 30000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    const onOffline = () => { setReadOnly(true); setSyncStatus("Offline · saved copy"); };
    window.addEventListener("online", onVisible);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      refreshRef.current = async () => {};
      window.clearInterval(interval);
      window.removeEventListener("online", onVisible);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void client.removeChannel(channel);
    };
  }, [user, retryCount, messageCursor]);

  useEffect(() => {
    if (!user || !snapshot || readOnly || messageCursor || signedOutRef.current) return;
    let active = true;
    void saveOfflineSnapshot(user.id, { snapshot, savedAt: lastSyncedAt ?? new Date().toISOString() }).then(() => {
      if (active) setCacheWarning("");
    }).catch(() => {
      if (active) setCacheWarning("This browser couldn’t save an offline copy. Keep a connection when reopening.");
    });
    return () => { active = false; };
  }, [user, snapshot, readOnly, messageCursor, lastSyncedAt]);

  const requireSpace = () => {
    if (!supabase || !user || !snapshot) throw new Error("Please sign in to your couple space.");
    if (readOnly || !navigator.onLine) throw new Error("You’re viewing a saved copy. Reconnect or enable your VPN, then retry sync before making changes.");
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
    if (!oldest || !hasOlderMessages || messagesLoading || readOnly) return;
    setMessagesLoading(true);
    setMessageCursor({ created_at: oldest.created_at, id: oldest.id });
  };
  const markMessageSeen = async (message: CoupleMessage) => {
    const { client, coupleId, userId } = requireSpace();
    await acknowledgeMessages(client, coupleId, userId, [message], true);
    await refreshRef.current();
  };
  const showLatestMessages = () => {
    if (!messageCursor || messagesLoading || readOnly) return;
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
    signedOutRef.current = true;
    const userId = identityRef.current?.id;
    identityRef.current = null;
    setSnapshot(null);
    setUser(null);
    setReadOnly(true);
    setLoading(false);
    setMessageCursor(null);
    setLastSyncedAt(null);
    setError("");
    try { localStorage.removeItem(authStorageKey); } catch { setCacheWarning("Please clear this site’s data if offline storage cannot be removed."); }
    if (userId) {
      await clearPushBinding(userId).catch(() => {});
      void disablePush(userId).catch(() => {});
      await clearOfflineSnapshot(userId);
    }
    if (supabase) {
      void supabase.auth.signOut({ scope: "local" }).finally(() => {
        try { localStorage.removeItem(authStorageKey); } catch { return; }
      }).catch(() => {});
    }
  };

  return <CoupleContext.Provider value={{ configured: !!supabase, user, loading, error, syncStatus, readOnly, lastSyncedAt, cacheWarning, partnerActivity, activityStatus, snapshot, retry: () => setRetryCount((value) => value + 1), signOut, sendMessage, editMessage, deleteMessage, markMessageSeen, loadOlderMessages, showLatestMessages, viewingHistory: !!messageCursor, messagesLoading, hasOlderMessages, addScore, resetScore, savePhoto, saveStory }}>{children}</CoupleContext.Provider>;
}
