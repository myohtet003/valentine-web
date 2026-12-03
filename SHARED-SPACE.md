# Your shared couple space

The app now supports two signed-in partners sharing LoveScore, the two dashboard photo slots, anniversary date/title, and notes. Daily Note has been removed from Today.

This needs a Supabase project. The repository contains the implementation and database schema, but no live project has been connected or deployed. Until the two environment variables are set, the existing local dashboard and local scores still work and are labeled as device-only. Messages cannot be sent in local mode. Local history is not automatically uploaded.

## Connect once

1. Create a Supabase project you control.
2. Run `supabase/schema.sql` once in its SQL Editor. It creates private tables, access policies, score aggregation, and Realtime publication entries. This is a first-install schema, not an idempotent migration. Do not run it twice against the same database.
3. In Authentication → Users, create two confirmed email/password users: one for you and one for your girlfriend. Each person should use their own account. You can disable new public signups; the app has no signup form. Do not put either password into source code, SQL, or Vercel environment variables.
4. Copy their user UUIDs and run this in the SQL Editor, replacing the two placeholder IDs:

   ```sql
   insert into public.couples
     (partner_a, partner_b, name_a, name_b, start_date, title)
   values
     ('YOUR_AUTH_USER_UUID', 'HER_AUTH_USER_UUID', 'Mg', 'Ma', '2023-04-17', 'Our Love Story');
   ```

   Link each account to exactly one couple row. Client accounts cannot create or change membership. An authenticated account with no couple row cannot access the shared pages.

5. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the project's URL and public publishable key. Never use a service-role or secret key in this frontend. Restart `npm run dev` after changing environment variables.
6. Add those same two variables to your Vercel project's environment settings and redeploy. Open the same deployment on both devices and sign in separately.

No Vercel server or database password is needed by this frontend. Supabase Auth identifies each person; database row-level security restricts records to the two accounts in the couple row. The old anniversary-date unlock is only used in local mode, not as shared-data authorization.

## Behavior

For an already-connected database, run `supabase/migrations/20261202_message_actions.sql` in a new Supabase SQL Editor query to enable editing and deleting notes. It is safe to rerun. Do not rerun the full first-install schema. New installations using the updated `schema.sql` already include these functions and columns.

To enable shared LoveScore Reset on an existing database, also run `supabase/migrations/20261202_score_reset.sql`. It preserves existing scores during installation and is safe to rerun. After confirmation, either partner can reset both totals to zero by starting a new score round. Old events remain stored but are excluded from the current totals and recent changes. Messages and photos are unaffected. The updated first-install schema includes this migration too.

To enable message delivery/read receipts and partner activity, run `supabase/migrations/20261203_message_receipts_activity.sql` in a new SQL Editor query. It is safe to rerun and does not delete existing notes. Existing notes start without receipts; the recipient's next online sync/view will acknowledge them. Updated first-install schemas already include this migration.

- Love adds one point; care/pout subtracts one from the net score. Both partners see the same combined score. Each change is a separate server record with its author and server timestamp. Recent changes are collapsed by default; opening the section shows at most 20 current-round entries inside a bounded scroll panel. Totals include every event in the current round. Reset starts a new round on both devices after confirmation, without deleting prior records. Score inserts and resets lock the couple row so concurrent changes are assigned to a definite round by the server.
- Both people can replace either dashboard photo. Each slot is a separate record, so changing different slots at once preserves both changes. For the same slot, the last accepted save wins. Images are resized to at most 800 pixels, converted to JPEG, and kept as small private database records; these two photos do not use public storage URLs. Existing local photos must be selected again to share them. Static scrapbook images stay bundled with the app.
- Notes are shown 20 at a time in a fixed-height inbox. It starts with the latest notes at the bottom. Load older messages replaces the current page with the previous 20 using a stable timestamp/ID cursor; Back to latest returns immediately to the present. Jump to latest scrolls to the bottom of the current inbox, and receiving messages does not force-scroll while you are reading above it. Older pages also refresh on shared updates. New notes are not displayed while browsing history until you return to the latest page.
- Each sender can edit their own notes with Save/Cancel controls, or delete them after confirmation. Edits show an Edited label. Conflicting edits from another device are rejected instead of silently overwritten. Deleting overwrites the original text and leaves a small deleted-note marker visible to both partners; the original text cannot be restored. Direct client UPDATE/DELETE access remains disabled: the database functions check the sender and couple membership.
- New-note drafts are saved on this device for the signed-in account, so leaving the page or reopening offline preserves them when browser storage is available. Sign-out removes the draft. Retrying the same draft within the mounted composer uses the same request ID to avoid duplicate messages after a response is lost; the request ID does not survive a reload.
- Production Vercel deployments of this project's Supabase backend use a same-origin HTTP relay for authentication and shared data. Direct Supabase Realtime sockets are disabled in relay mode; updates arrive through the existing 30-second foreground refresh and an immediate refresh after your own writes/reconnect/tab activation. Local development and direct mode retain Realtime. The status bar reports the connection state. Offline writes are not queued and are never presented as synced. See [NETWORK-ACCESS.md](NETWORK-ACCESS.md) for deployment and limits.
- Optional background push notifications require the separate setup in [PUSH-NOTIFICATIONS.md](PUSH-NOTIFICATIONS.md) and permission on each device. Push-service acceptance does not mean Delivered or Seen. Sent means the server saved a note; Delivered means the recipient's app fetched that version online; Seen means the incoming note remained visible in a focused, foreground inbox for about 700 ms. Offscreen, background, and offline cached views do not send Seen acknowledgements. The bottom navigation area is excluded from read visibility. This indicates display, not proof that a person read or understood every word. Editing resets receipts so a new version does not inherit an old Seen marker.
- The notes header shows your partner's activity. Foreground/focused online sessions send a server-timestamped heartbeat about every 15 seconds; background/blur tries to mark that device inactive. Other open devices are considered separately. Abrupt app closure or connection loss expires online presence after about 75 seconds. iOS background suspension can delay updates, so status is approximate. Last-active text uses server time and updates in minutes/hours/days. Offline mode shows activity as unavailable, rather than pretending your partner is online.
- If shared sync fails after loading, the last snapshot remains visible with an error and retry control. Writes are confirmed only after the server accepts them. A write can succeed even if the subsequent refresh fails; check the sync status before repeating a score change.

## Verify before deploying

Use two browsers/devices signed into different partner accounts:

1. Add love on one device and care on the other, including at the same time. Confirm both totals converge and the history shows the correct two authors. Refresh both browsers and check persistence.
2. Replace each photo from either device. Confirm the other device updates and the birthday memories page uses the same shared images. Update different slots simultaneously and check both survive.
3. Send Burmese text, multiple lines, and emoji in both directions. Check author labels, timestamps, persistent messages after refresh, and that a failed send retains its draft. Disconnect the network: writes must show errors, not fake success. Reconnect and retry.
4. Change the anniversary title/date and check the partner's timer updates. Invalid dates or empty titles must be rejected.
5. Sign out and try direct `/lovescore` and `/birthday-memories` URLs: the login screen must appear. A third confirmed account not linked to the couple must not see the shared space.
6. With a third user's token, attempt to select the couple/photos/messages/events and insert records for the couple: reads must return no records and writes must fail. Attempt to spoof a partner's sender/actor ID while logged in as the other partner: writes must fail. Client membership changes and direct table UPDATE/DELETE of messages must fail. Edit/delete functions must reject the other partner's notes and outsider requests.
7. Disable Realtime temporarily and confirm foreground fallback refresh still updates within about 30 seconds. Restore it afterward.
8. Edit a note and confirm the other device sees the updated text and Edited label. Cancel an edit without changing the stored text. Delete your own note, confirm, and check that both devices see only its deleted marker. A stale edit started on a second device must fail after the first device saves changes.
9. With more than 20 notes, open older pages and return to the latest. Check that every note can be reached without duplicates, including notes with identical timestamps. Check fixed inbox height, preserved reading position during incoming updates, and the jump-to-bottom control.
10. Cancel a score reset and verify nothing changes. Confirm Reset and check both devices show zero totals and no current-round history. Add a new score afterward and check it counts. Photos and notes must remain intact. History must stay collapsed on initial page entry and bounded when expanded.
11. Send a note with the recipient offline: it must show Sent. Open the recipient's app on Scrapbook: receiving the note during sync may show Delivered, but must not show Seen. Open Today and scroll the incoming note into view: after about 700 ms it should become Seen. Keep notes offscreen/in the clipped inbox or background the tab: they must not become Seen until actually displayed in the foreground. Edit the sent note and check receipts reset for the edited version.
12. Keep one partner's app focused/online and confirm Online now appears on the other device. Switch away or close it; verify last-active status replaces online after a short delay (within the heartbeat expiry when closure cannot be reported). Open iPhone and iPad simultaneously: backgrounding one must not hide the other active device. Disable VPN/network and confirm activity becomes unavailable locally and expires remotely. Third accounts and anonymous callers must not read activity or acknowledge receipts.

Compilation and frontend lint can run without a configured project. The schema and access policies were verified in a temporary local PostgreSQL simulation: partner reads/writes, totals, independent photo slots, server timestamps, rejected sender spoofing and membership changes, and outsider/anonymous denial passed. The Realtime publication and actual cross-device synchronization still require the project and accounts above; they have not been tested against live Supabase in this workspace.

The message-actions migration was also checked locally for safe reruns, own-message edits/deletes, validation, stale-edit rejection, removal of original text, rejected partner/outsider/anonymous actions, and 45-message pagination with equal timestamps.

The score-reset migration was checked locally for preservation of preexisting totals on installation, resets by either partner, correct new-round totals, server assignment of event rounds, unaffected messages/photos/old events, rejected outsider/anonymous resets, and safe migration reruns after scores have changed. Actual multi-device Realtime reset behavior still needs live verification.

Receipt/activity checks passed locally for server timestamps, recipient-only acknowledgements, stale message-version rejection, edit receipt resets, safe migration reruns, activity ordering/multiple devices/expiry, outsider isolation, relative time labels, and foreground/visible-only read detection. Live two-device and iOS lifecycle behavior still require the checks above.

Official references: [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords), [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes), [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security).
