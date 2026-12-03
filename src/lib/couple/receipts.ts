import type { SupabaseClient } from "@supabase/supabase-js";
import type { CoupleMessage } from "./context";
import { withConnectionDeadline } from "./connection";

export function mergeMessageSnapshot(incoming: CoupleMessage[], previous: CoupleMessage[]) {
  const known = new Map(previous.map((message) => [message.id, message]));
  return incoming.map((message) => {
    const saved = known.get(message.id);
    if (!saved) return message;
    if (saved.deleted_at && !message.deleted_at) return saved;
    const version = message.edited_at ?? message.created_at;
    const savedVersion = saved.edited_at ?? saved.created_at;
    if (Date.parse(savedVersion) > Date.parse(version)) return saved;
    if (savedVersion !== version) return message;
    return { ...message, delivered_at: message.delivered_at ?? saved.delivered_at, read_at: message.read_at ?? saved.read_at };
  });
}

export async function acknowledgeMessages(client: SupabaseClient, coupleId: string, userId: string, messages: CoupleMessage[], seen: boolean) {
  const pending = messages.filter((message) => message.sender_id !== userId && !message.deleted_at && (seen ? message.read_at === null : message.delivered_at === null));
  if (pending.length === 0) return;
  await withConnectionDeadline(async (signal) => {
    const result = await client.rpc("acknowledge_couple_messages", {
      target: coupleId,
      message_versions: pending.slice(0, 20).map((message) => ({ id: message.id, version: message.edited_at ?? message.created_at })),
      mark_seen: seen,
    }).abortSignal(signal);
    if (result.error) throw new Error(result.error.message);
  });
}

export function activityLabel(activity: { online: boolean; last_active_at: string | null; server_now: string; fetchedAt: number }, now: number) {
  const elapsed = Math.max(0, now - activity.fetchedAt);
  if (!activity.last_active_at) return { online: false, text: "No recent activity yet" };
  const age = Math.max(0, Date.parse(activity.server_now) + elapsed - Date.parse(activity.last_active_at));
  if (!Number.isFinite(age)) return { online: false, text: "Activity unavailable" };
  if (activity.online && age < 75000 && elapsed < 45000) return { online: true, text: "Online now" };
  const minutes = Math.floor(age / 60000);
  if (minutes < 1) return { online: false, text: "Last active just now" };
  if (minutes < 60) return { online: false, text: `Last active ${minutes} min ago` };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { online: false, text: `Last active ${hours} hr ago` };
  return { online: false, text: `Last active ${Math.floor(hours / 24)} day${hours >= 48 ? "s" : ""} ago` };
}
