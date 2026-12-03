import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

interface WebSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

type PushSender = (subscription: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string) => Promise<unknown>;

export function trustedPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    const host = url.hostname;
    return url.protocol === "https:" && (!url.port || url.port === "443") && !url.username && !url.password && !url.hash && endpoint.length <= 2048 && (host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com" || host === "push.apple.com" || host.endsWith(".push.apple.com") || host === "notify.windows.com" || host.endsWith(".notify.windows.com"));
  } catch { return false; }
}

async function secretMatches(received: string, expected: string) {
  const encode = new TextEncoder();
  const [left, right] = await Promise.all([crypto.subtle.digest("SHA-256", encode.encode(received)), crypto.subtle.digest("SHA-256", encode.encode(expected))]);
  const first = new Uint8Array(left);
  const second = new Uint8Array(right);
  let difference = 0;
  for (let index = 0; index < first.length; index++) difference |= first[index] ^ second[index];
  return difference === 0;
}

export function createPushHandler(client: SupabaseClient, send: PushSender, webhookSecret: string) {
  return async (request: Request) => {
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    if (webhookSecret.length < 32 || !await secretMatches(request.headers.get("x-push-secret") ?? "", webhookSecret)) return new Response("Unauthorized", { status: 401 });
    try {
      const text = await request.text();
      if (text.length > 30000) return new Response("Payload too large", { status: 413 });
      const payload = JSON.parse(text);
      if (payload.type !== "INSERT" || payload.schema !== "public" || payload.table !== "couple_messages" || !/^[0-9a-f-]{36}$/i.test(payload.record?.id ?? "")) return new Response("Invalid webhook", { status: 400 });
      const messageResult = await client.from("couple_messages").select("id,couple_id,sender_id,deleted_at,read_at").eq("id", payload.record.id).maybeSingle();
      if (messageResult.error) throw new Error("Message lookup failed");
      const message = messageResult.data;
      if (!message || message.deleted_at || message.read_at) return new Response(null, { status: 204 });
      const coupleResult = await client.from("couples").select("partner_a,partner_b").eq("id", message.couple_id).maybeSingle();
      if (coupleResult.error) throw new Error("Couple lookup failed");
      const couple = coupleResult.data;
      if (!couple || ![couple.partner_a, couple.partner_b].includes(message.sender_id)) return new Response(null, { status: 204 });
      const recipient = message.sender_id === couple.partner_a ? couple.partner_b : couple.partner_a;
      const subscriptions = await client.from("couple_push_subscriptions").select("id,endpoint,p256dh,auth").eq("couple_id", message.couple_id).eq("user_id", recipient);
      if (subscriptions.error) throw new Error("Subscription lookup failed");
      let sent = 0;
      let failed = 0;
      for (const subscription of (subscriptions.data ?? []) as WebSubscription[]) {
        if (!trustedPushEndpoint(subscription.endpoint)) continue;
        const claim = await client.rpc("claim_message_push", { note_id: message.id, device_subscription: subscription.id });
        if (claim.error) { failed++; continue; }
        if (!claim.data) continue;
        try {
          await send({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } }, JSON.stringify({ type: "new-note", messageId: message.id, recipientId: recipient, coupleId: message.couple_id }));
          const saved = await client.from("message_push_deliveries").update({ delivered_at: new Date().toISOString() }).eq("message_id", message.id).eq("subscription_id", subscription.id).eq("claim_token", claim.data);
          if (saved.error) throw new Error("Couldn’t record push acceptance");
          sent++;
        } catch (failure) {
          const status = typeof failure === "object" && failure !== null && "statusCode" in failure ? Number(failure.statusCode) : 0;
          if (status === 404 || status === 410) {
            await client.from("couple_push_subscriptions").delete().eq("id", subscription.id);
          } else {
            failed++;
            await client.from("message_push_deliveries").update({ lease_until: new Date().toISOString() }).eq("message_id", message.id).eq("subscription_id", subscription.id).eq("claim_token", claim.data);
          }
        }
      }
      return Response.json({ sent, failed }, { status: failed > 0 ? 503 : 200 });
    } catch (failure) {
      if (failure instanceof SyntaxError) return new Response("Invalid JSON", { status: 400 });
      return Response.json({ error: "Push processing failed. Check the function configuration and database setup." }, { status: 500 });
    }
  };
}
