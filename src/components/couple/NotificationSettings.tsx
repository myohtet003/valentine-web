import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, LoaderCircle } from "lucide-react";
import { useCouple } from "../../lib/couple/context";
import { disablePush, enablePush, getPushBinding, ownsPush, pushPublicKey, pushSupported } from "../../lib/couple/push";

export function NotificationSettings() {
  const shared = useCouple();
  const userId = shared.user?.id;
  const coupleId = shared.snapshot?.couple.id;
  const [enabledFor, setEnabledFor] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const busyRef = useRef(false);
  const enabled = !!userId && enabledFor === userId;

  useEffect(() => {
    if (!userId || !coupleId || shared.readOnly || !pushSupported() || !pushPublicKey) return;
    let active = true;
    void (async () => {
      const binding = await getPushBinding();
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription && Notification.permission === "granted" && await ownsPush(coupleId, subscription)) {
        if (active && binding?.userId === userId && binding.coupleId === coupleId) setEnabledFor(userId);
      } else if (active) setEnabledFor("");
    })().catch(() => {});
    return () => { active = false; };
  }, [userId, coupleId, shared.readOnly]);

  const toggle = async () => {
    if (!userId || !coupleId || busyRef.current) return;
    setMessage("");
    if (!pushSupported()) {
      setMessage("On iPhone/iPad, add this website to your Home Screen, open it from its icon, then enable notifications. A recent iOS/iPadOS version is required.");
      return;
    }
    if (!enabled && (!pushPublicKey || !import.meta.env.PROD)) { setMessage("Notifications need the deployed app and notification setup first."); return; }
    if (shared.readOnly && !enabled) { setMessage("Reconnect or enable your VPN before enabling notifications."); return; }
    busyRef.current = true;
    setBusy(true);
    try {
      if (enabled) {
        await disablePush(userId);
        setEnabledFor("");
        setMessage("Message notifications are off on this device.");
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") throw new Error(permission === "denied" ? "Notifications are blocked. Allow them in your device’s notification settings, then try again." : "Notifications weren’t enabled. You can try again whenever you like.");
        await enablePush(userId, coupleId);
        setEnabledFor(userId);
        setMessage("Notifications enabled on this device. Enable them separately on your other devices too.");
      }
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : "Couldn’t update notifications. Please try again.");
    } finally { busyRef.current = false; setBusy(false); }
  };

  if (!shared.configured || !userId || !coupleId) return null;
  return <div className="mt-1">
    <button type="button" aria-label={enabled ? "Turn message notifications off on this device" : "Enable message notifications on this device"} aria-pressed={enabled} title={enabled ? "Notifications on · tap to turn off" : "Enable notifications"} disabled={busy} onClick={() => { void toggle(); }} className="flex min-h-9 items-center gap-1.5 rounded-full text-[10px] text-[#95556E] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#AE506D]">
      {busy ? <LoaderCircle size={13} className="animate-spin motion-reduce:animate-none" /> : enabled ? <Bell size={13} /> : <BellOff size={13} />}{enabled ? "Notifications on" : "Enable notifications"}
    </button>
    {message && <p role="status" className="pb-2 text-[10px] leading-6 text-[#986975]">{message}</p>}
  </div>;
}
