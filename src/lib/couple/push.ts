import { supabase } from "./client";
import { withConnectionDeadline } from "./connection";

const settingsCache = "love-push-settings-v1";
const settingsPath = "/__push_owner";
export const pushPublicKey = import.meta.env.VITE_PUSH_PUBLIC_KEY as
  | string
  | undefined;

export function pushSupported() {
  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function getPushBinding(): Promise<{
  userId: string;
  coupleId: string;
} | null> {
  try {
    return (
      (await (
        await (await caches.open(settingsCache)).match(settingsPath)
      )?.json()) ?? null
    );
  } catch {
    return null;
  }
}

export async function clearPushBinding(userId: string) {
  const binding = await getPushBinding();
  if (binding?.userId === userId)
    await (await caches.open(settingsCache)).delete(settingsPath);
}

export async function savePushBinding(userId: string, coupleId: string) {
  await (
    await caches.open(settingsCache)
  ).put(
    settingsPath,
    new Response(JSON.stringify({ userId, coupleId }), {
      headers: { "Content-Type": "application/json" },
    }),
  );
}

export function applicationKey(key: string): Uint8Array<ArrayBuffer> {
  const binary = atob(
    key.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (key.length % 4)) % 4),
  );
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export async function readyPushWorker() {
  let timer: number | undefined;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(
          () =>
            reject(
              new Error(
                "Refresh the app and let offline setup finish before enabling notifications.",
              ),
            ),
          10000,
        );
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}

export async function ownsPush(
  coupleId: string,
  subscription: PushSubscription,
) {
  if (!supabase) return false;
  const response = await withConnectionDeadline(
    async (signal) =>
      await supabase!
        .rpc("has_couple_push", {
          target: coupleId,
          address: subscription.endpoint,
        })
        .abortSignal(signal),
  );
  if (response.error)
    throw new Error(
      "Notifications aren’t connected yet. Please finish the notification setup first.",
    );
  return response.data === true;
}

export async function enablePush(userId: string, coupleId: string) {
  if (!supabase || !pushPublicKey)
    throw new Error(
      "Notifications aren’t connected yet. Please finish the notification setup first.",
    );
  const registration = await readyPushWorker();
  await new Promise<void>((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => { channel.port1.close(); reject(new Error("Refresh the app update at the top, then enable notifications again.")); }, 3000);
    channel.port1.onmessage = (event) => {
      window.clearTimeout(timer);
      channel.port1.close();
      if (event.data?.push) resolve();
      else reject(new Error("Please refresh the app before enabling notifications."));
    };
    registration.active?.postMessage({ type: "CHECK_PUSH_SUPPORT" }, [channel.port2]);
  });
  const publicKey = applicationKey(pushPublicKey);
  if (publicKey.length !== 65)
    throw new Error("The notification key is invalid.");
  let subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    const currentKey = subscription.options.applicationServerKey;
    const matchesKey =
      currentKey &&
      new Uint8Array(currentKey).every(
        (value, index) => value === publicKey[index],
      ) &&
      currentKey.byteLength === publicKey.byteLength;
    if (!matchesKey || !(await ownsPush(coupleId, subscription))) {
      if (!(await subscription.unsubscribe()))
        throw new Error("Couldn’t update this notification device. Please try again.");
      subscription = null;
    }
  }
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  const result = await withConnectionDeadline(
    async (signal) =>
      await supabase!
        .rpc("register_couple_push", {
          target: coupleId,
          subscription: subscription!.toJSON(),
        })
        .abortSignal(signal),
  );
  if (result.error) throw new Error(result.error.message);
  await savePushBinding(userId, coupleId);
}

export async function disablePush(userId: string) {
  const binding = await getPushBinding();
  if (binding && binding.userId !== userId) return;
  await clearPushBinding(userId);
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  const removed = await subscription.unsubscribe();
  if (!removed)
    throw new Error("Couldn’t turn notifications off. Please try again.");
  if (supabase && navigator.onLine) {
    const response = await withConnectionDeadline(
      async (signal) =>
        await supabase!
          .rpc("unregister_couple_push", { address: endpoint })
          .abortSignal(signal),
    );
    if (response.error)
      throw new Error(
        "Notifications are off on this device, but reconnect to finish removing its server registration.",
      );
  }
}
