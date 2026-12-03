import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webPush from "npm:web-push@3.6.7";
import { createPushHandler } from "../_shared/message-push.ts";

function required(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing function secret: ${name}`);
  return value;
}

webPush.setVapidDetails(
  required("VAPID_SUBJECT"),
  required("VAPID_PUBLIC_KEY"),
  required("VAPID_PRIVATE_KEY"),
);
const client = createClient(
  required("SUPABASE_URL"),
  required("SUPABASE_SERVICE_ROLE_KEY"),
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const handler = createPushHandler(
  client,
  (subscription, payload) =>
    webPush.sendNotification(subscription, payload, {
      TTL: 3600,
      urgency: "normal",
      timeout: 10000,
    }),
  required("PUSH_WEBHOOK_SECRET"),
);

Deno.serve(handler);
