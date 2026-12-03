# Access without a VPN

The earlier local-only app did not need a live shared database. The shared version signs in and loads private notes, scores, photos, and activity from Supabase. If the website itself loads but Connecting or shared actions fail without a VPN, a blocked or unreachable Supabase connection is one possible cause. This does not establish which network or authority is blocking it.

## What changed

On hosted production builds for `qioqmkksilaxxdmeenpj.supabase.co`, the browser now calls its own website origin under `/backend/auth/v1/` and `/backend/rest/v1/`. Vercel forwards these HTTPS requests to the existing Supabase project. Authentication, token refresh, notes, receipts, notification-device registration, shared photos, scores, and partner activity use this route. Supabase authentication and row-level security still apply; no service-role key is added to the browser.

Only those two fixed upstream routes are exposed; this is not an arbitrary URL proxy. Authentication and database responses are explicitly excluded from CDN and service-worker caching. The separate existing per-account IndexedDB snapshot remains available offline. Existing sessions and cache keys retain their original project identity, so a relay deployment does not deliberately sign users out or merge accounts.

Direct Realtime sockets are not attempted in relay mode. The app instead uses its existing 30-second foreground refresh, plus immediate refreshes after local writes and when returning to the app. Partner activity still checks approximately every 15 seconds. Other-device changes and receipts can therefore take up to the polling interval to appear, or longer on a slow connection. Background push remains separate: Supabase sends to Apple/Google push services, which must themselves be reachable by the phone.

## Deploy

1. Keep `VITE_SUPABASE_URL` set to the original `https://qioqmkksilaxxdmeenpj.supabase.co`. Do not replace it with `/backend` or the Vercel URL; it also identifies existing session/offline storage.
2. Keep the existing public Supabase and VAPID keys unchanged. No new private keys, database changes, or Edge Function deployment is required for the relay.
3. Push the code and `vercel.json`, then deploy the update to Vercel. The relay defaults on for hosted production builds. An existing `VITE_SUPABASE_RELAY=false` setting opts out; otherwise no new Vercel variable is needed.
4. Open the new deployment with a working connection and apply the app's Refresh update if offered. Then test without the VPN on each phone/tablet.
5. Check that the status reads Connected · secure relay, sign-in works, and notes, score changes, and photo changes synchronize between two accounts. Allow around 30 seconds for remote changes.

The fixed rewrite destination and client project guard must both be updated if you move to a different Supabase project. A production build served by a non-Vercel host needs equivalent reverse-proxy routes or `VITE_SUPABASE_RELAY=false`. Localhost development and `npm run preview` retain direct Supabase access and cannot prove the Vercel relay works.

## Verify the deployed relay

In browser developer tools, authentication/database requests should go to the website's own `/backend/` paths, not directly to `*.supabase.co`. Confirm token requests, RPC POSTs, and database GET/POST requests retain their query parameters, payloads, authorization, and API key. Responses must be JSON with private/no-store headers, never the SPA HTML page or a shared CDN cache hit. Do not share token/request-header screenshots.

Test two separately signed-in accounts and an unrelated account to confirm existing RLS isolation. Reload a signed-in account and check token refresh. Disable the network entirely and confirm the saved read-only view still works without pretending changes were sent.

Local checks passed for production/direct-mode selection, session-key preservation, SDK sign-in and database/RPC request routing, query parameters, JSON bodies, API-key/authorization headers, fixed rewrite targets, cache controls, and service-worker API bypass. The production build and targeted lint checks passed. Actual Vercel forwarding and VPN-free reachability have not been tested on your network yet.

## Limits

This is intended to remove direct browser access to a potentially blocked Supabase domain, not guarantee access on every Myanmar network. If the Vercel website/domain/IP or Apple's push connection is also blocked, relaying database requests cannot fix that. A reachable custom website domain or another hosting provider may then be necessary; neither can be guaranteed in advance. Live tests on your actual mobile/Wi-Fi networks are required.

Relayed traffic counts toward Vercel networking usage and is subject to Vercel/Supabase limits. The relay does not make the app offline, remove internet requirements, or change your database security rules.

Reference: [Vercel external rewrites and disabling rewrite caching](https://vercel.com/docs/rewrites).
