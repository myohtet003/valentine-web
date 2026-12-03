# Message notifications

The app supports opt-in Web Push for new notes, including when the sender closes the page. It is not enabled by adding the frontend button alone: complete the server setup below first.

## 1. Update the database

For your existing project, run **only** `supabase/migrations/20261203_message_push.sql` in the Supabase SQL Editor. The earlier message-actions and receipts migrations must already be installed. Do not rerun the full schema on your existing database. Fresh installations can use `supabase/schema.sql` instead.

The migration adds private device registrations and push-delivery claims. Browsers cannot read either table. Signed-in members can register/check/remove only their own device through RPCs. Sending is restricted to the other partner's devices; the service-role-only claim prevents normal webhook replays from sending duplicates.

## 2. Generate keys locally

Run in your project terminal:

```sh
node scripts/generate-push-keys.mjs
```

Save the output privately, not in GitHub or screenshots. Keep this same key pair across deployments; changing it requires devices to re-enable notifications.

In **Supabase → Edge Functions → Secrets**, add:

| Secret | Value |
| --- | --- |
| `VAPID_PUBLIC_KEY` | Generated public key |
| `VAPID_PRIVATE_KEY` | Generated private key |
| `VAPID_SUBJECT` | `mailto:YOUR_REAL_EMAIL_ADDRESS` |
| `PUSH_WEBHOOK_SECRET` | Generated random webhook secret |

Supabase-hosted functions already supply `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never copy a service-role key into the frontend.

In **Vercel → Project Settings → Environment Variables**, add **Config** `VITE_PUSH_PUBLIC_KEY` with the exact same public key. Select Production (and Preview if wanted). Add it to `.env.local` for local production-preview testing, then redeploy Vercel. Only this public key belongs in a `VITE_` variable. The private key and webhook secret must never use that prefix.

## 3. Deploy the Edge Function

Using the Supabase CLI from this project directory:

```sh
npx supabase login
npx supabase functions deploy send-message-push --project-ref YOUR_PROJECT_REF
```

The project ref is the project identifier in your Supabase URL, not the display name. The committed function config disables JWT verification for this webhook endpoint, but **every request must still pass the custom secret check**. This does not disable database authentication or RLS. Keep both the function entrypoint and its shared helper when deploying.

## 4. Connect the database webhook

In **Supabase → Database → Webhooks**, create a webhook:

- Name: `new-note-notification`
- Table: `public.couple_messages`
- Event: **INSERT only**, not UPDATE or DELETE
- Type: HTTP request; method: POST
- URL: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-message-push`
- Headers: `Content-Type: application/json` and `x-push-secret: YOUR_PUSH_WEBHOOK_SECRET`
- If a timeout setting is available, use 30,000 ms. Sending to several devices can take time.

The function rechecks the saved message and actual couple membership rather than trusting webhook recipient fields. Deleted/already-seen notes are skipped. Lock-screen previews never include note text or names. Message editing and receipt updates do not trigger new notifications.

Failures do not cancel a saved note. Expired subscriptions (404/410) are removed. Claims allow up to three attempts after a 60-second lease expires; there is no retry scheduler in this project. Review webhook/function logs and retry failed deliveries when needed. Web Push is best-effort, not an exactly-once delivery guarantee.

## 5. Enable on each iPhone/iPad

1. Use iOS/iPadOS **16.4 or later**, open the deployed website in Safari, then Share → Add to Home Screen. Enable Open as Web App if shown.
2. Open it from the new Home Screen icon and sign in. Apply the app's Refresh update if offered.
3. In the notes section, tap **Enable notifications**, then **Allow** in the system prompt.
4. Repeat separately on her iPhone and iPad, and on your device if you want incoming alerts too.

Permission is requested only after a button tap. If denied, allow notifications through device settings before retrying. The button can turn off alerts for that installation. Signing out clears its local account binding and unsubscribes the device; an already queued alert may still display a generic settings notice.

## Check before sharing

- Enable on Ma's installed app, close it, then send a new note as Mg. Only Ma's devices should receive a generic new-note notification. Repeat in the opposite direction.
- Tap an alert: it should open Today at the notes section. It must not mark Seen merely because a push was accepted; the note still needs to be visibly displayed in a focused inbox.
- Edit/delete a note: no new push should be triggered. Replay the same successful webhook: no duplicate should be sent.
- Requests without the custom secret must return 401. Anonymous/third-party users must not register for your couple, read device tables, or claim a delivery. Non-push-service URLs must be rejected.
- Turn alerts off, sign out, or change accounts and check the previous account no longer receives new note alerts on that installation.

Focus modes, notification settings, connectivity, blocked services/VPN, OS scheduling, and permission revocation can prevent or delay alerts. Offline caching cannot deliver new messages. No custom notification sound or Telegram-level delivery guarantee is provided.

Local checks cover the complete SQL schema and migration reapplication, private-table access, subscription ownership, endpoint restrictions, recipient-only claims, retry/replay limits, deleted/read-note exclusions, webhook authentication, generic payloads, expired-device cleanup, and worker click routing. The frontend builds and the function passes Deno type checking. Actual background delivery still needs the configuration above and testing on the installed iPhone/iPad app.

References: [WebKit: iPhone/iPad Web Push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [Supabase Database Webhooks](https://supabase.com/docs/guides/database/webhooks), [Supabase function deployment](https://supabase.com/docs/guides/functions/deploy).
