# Offline access

After deploying this update, visit the website once with a working connection/VPN on each device. Sign in and let the app finish saving for offline visits. Your iPhone and iPad have separate browser storage, so set up both. Safari's Add to Home Screen can then open the site as Our Little World.

## What is saved

- The production app shell, styles, icons, and bundled scrapbook/memory photos are precached by a versioned service worker.
- The last successful latest-page snapshot is kept in IndexedDB for the current Supabase project and signed-in account: anniversary details, two shared photos, current score, up to 20 recent score changes, and up to 20 latest messages. History pages do not replace this latest-page offline copy.
- New-note drafts are saved separately for that account on this device. They are not automatically sent when you reconnect.

Offline mode is read-only: shared photo uploads, story changes, score changes/resets, message sending/editing/deletion, and loading uncached history need a working backend connection. Your timer, animations, scrapbook, and saved content remain available. Music and voice recordings are not precached because they can be large; their playback may still require a connection.

## Connection behavior

Hosted production builds now relay this project's authentication and database requests through Vercel to reduce dependence on direct Supabase reachability. See [NETWORK-ACCESS.md](NETWORK-ACCESS.md). This can help when Supabase is blocked but your Vercel website is reachable; it cannot guarantee VPN-free access if the website itself is blocked. Direct Realtime is disabled in relay mode, with foreground polling used instead.

Saved content loads before server sync finishes. Shared requests and account opening have bounded wait times, including when the device says it is online but Supabase is unreachable without a VPN. The offline banner shows the last sync time and a retry button. Sync automatically retries on reconnect, tab activation, and every 30 seconds in the foreground. A Realtime socket interruption alone does not label readable HTTP data as offline.

An offline viewer can reopen a previously signed-in account from its existing local session and saved snapshot, even if the token needs refresh. This does not authorize server access: the saved view stays read-only until a fresh server read succeeds. If the server explicitly rejects access or the account is no longer a couple member, its saved snapshot is cleared.

No cache can make an unreachable site load on its first-ever visit. If Vercel or Supabase is blocked on your network, you still need a VPN or another connection for first installation, first sign-in, and live synchronization. Browser storage deletion/eviction or signing out removes saved private content. Signing out is local-first and also clears the account's draft; signing in again requires connectivity. Static bundled photo assets are public website assets, not private database responses.

## Updates and hosting

Optional message push notifications need a network connection and the setup in [PUSH-NOTIFICATIONS.md](PUSH-NOTIFICATIONS.md). Caching does not bypass blocked push services or guarantee notifications without a VPN. New notes cannot arrive while fully offline.

New production builds generate a fresh `sw.js` cache manifest. The app offers a Refresh button when an updated worker is waiting, so new releases do not silently swap the page while you are typing. `vercel.json` keeps the worker revalidated and routes known app pages to the app shell. Supabase API responses and authentication requests are never stored in the service-worker cache; the offline snapshot contains no additional password or access-token copy.

Service-worker registration is enabled only in production builds. `npm run dev` does not install a worker. For local checks, use `npm run build` followed by `npm run preview`, then visit the preview URL on localhost. Vercel supplies HTTPS for production registration.

## Verify on iPhone/iPad

1. Open the deployed update with your VPN on, sign in, and wait for offline preparation to finish. Confirm the current photos, messages, and score are shown.
2. Close the app/tab, disable VPN and network access, and reopen the same URL or home-screen app. Navigate between Today, Memories, Scrapbook, LoveScore, and Birthday memories. The saved copy should open with an offline banner, not an endless Connecting screen.
3. Type a new note offline, leave Today, and return; then reload and check the draft remains. Sending, editing, resetting, and uploading must not claim success offline.
4. Restore your connection/VPN and tap Retry connection. Confirm fresh partner changes arrive and actions become enabled. Send the draft manually.
5. Sign out while offline. Reload and confirm the private saved view and draft no longer appear. Sign in with the other account online and verify the first account's cache is not restored.
6. Simulate an unreachable backend while the device still reports online. A previously saved account must remain readable; an account without a saved snapshot should show a useful connection message after roughly 10 seconds.
7. Deploy a small update and reopen online. Check the refresh notice, apply it, and confirm the new build still opens offline afterward.

Local worker/cache simulations verify precache file coverage, offline and slow-network navigation, cached photos, API bypass, update activation, cache cleanup, per-account isolation, record validation, and snapshot/draft removal. Real Safari installation and live VPN-blocking behavior require the device checks above.
