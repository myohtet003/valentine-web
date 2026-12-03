import type { SupabaseClient } from "@supabase/supabase-js";
import type { Couple, CoupleMessage, CoupleSnapshot, LoveEvent } from "./context";

export class AccessUnavailableError extends Error {}

export async function fetchCoupleSnapshot(client: SupabaseClient, userId: string, cursor: { id: string; created_at: string } | null, signal: AbortSignal): Promise<{ snapshot: CoupleSnapshot; hasOlderMessages: boolean }> {
  const result = await client.from("couples").select("*").or(`partner_a.eq.${userId},partner_b.eq.${userId}`).abortSignal(signal).maybeSingle();
  if (result.status === 401 || result.status === 403) throw new AccessUnavailableError("Please reconnect and sign in again to open your shared space.");
  if (result.error) throw new Error(result.error.message);
  if (!result.data) throw new AccessUnavailableError("Your account has not been linked to your couple space yet.");
  const couple = result.data as Couple;
  let messageQuery = client.from("couple_messages").select("*").eq("couple_id", couple.id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(21);
  if (cursor) messageQuery = messageQuery.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
  let eventQuery = client.from("love_events").select("id,actor_id,kind,created_at").eq("couple_id", couple.id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(20);
  if (couple.score_round) eventQuery = eventQuery.eq("round_id", couple.score_round);
  const [photos, messages, events, score] = await Promise.all([
    client.from("couple_photos").select("side,image").eq("couple_id", couple.id).abortSignal(signal),
    messageQuery.abortSignal(signal), eventQuery.abortSignal(signal),
    client.rpc("couple_score", { target: couple.id }).abortSignal(signal),
  ]);
  for (const response of [photos, messages, events, score]) {
    if (response.status === 401 || response.status === 403) throw new AccessUnavailableError("Please reconnect and sign in again to open your shared space.");
    if (response.error) throw new Error(response.error.message);
  }
  return {
    hasOlderMessages: (messages.data?.length ?? 0) > 20,
    snapshot: {
      couple,
      photos: { left: photos.data?.find((photo) => photo.side === "left")?.image ?? null, right: photos.data?.find((photo) => photo.side === "right")?.image ?? null },
      messages: (messages.data as CoupleMessage[]).slice(0, 20).reverse(),
      events: events.data as LoveEvent[], score: score.data as { good: number; bad: number },
    },
  };
}
