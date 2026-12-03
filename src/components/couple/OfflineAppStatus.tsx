import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";

export function OfflineAppStatus() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [notice, setNotice] = useState(() => import.meta.env.PROD && "serviceWorker" in navigator ? "Saving the app for offline visits…" : "");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let active = true;
    let reloading = false;
    let registration: ServiceWorkerRegistration | undefined;
    const cleanups: Array<() => void> = [];
    const reload = () => { if (reloading) window.location.reload(); };
    navigator.serviceWorker.addEventListener("controllerchange", reload);
    const updateAvailable = () => {
      if (active && registration?.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting);
    };
    const timer = window.setTimeout(() => { if (active) setNotice("Offline setup will finish when your connection improves."); }, 25000);
    void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((result) => {
      if (!active) return;
      registration = result;
      updateAvailable();
      const checkInstall = () => {
        const worker = result.installing;
        if (!worker) return;
        const checkState = () => {
          if (worker.state === "installed") updateAvailable();
          if (active && worker.state === "redundant" && !result.active) {
            window.clearTimeout(timer);
            setNotice("Offline saving couldn’t finish. Check your connection and storage, then reload.");
          }
        };
        worker.addEventListener("statechange", checkState);
        cleanups.push(() => worker.removeEventListener("statechange", checkState));
      };
      result.addEventListener("updatefound", checkInstall);
      cleanups.push(() => result.removeEventListener("updatefound", checkInstall));
      checkInstall();
      return navigator.serviceWorker.ready;
    }).then((ready) => {
      if (!active || !ready) return;
      window.clearTimeout(timer);
      setNotice("");
    }).catch(() => {
      if (active) { window.clearTimeout(timer); setNotice("Offline app saving isn’t available yet. Reconnect and reload to try again."); }
    });
    const applyUpdate = () => { reloading = true; };
    window.addEventListener("love-app-update", applyUpdate);
    return () => {
      active = false;
      window.clearTimeout(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", reload);
      window.removeEventListener("love-app-update", applyUpdate);
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  if (!waiting && !notice) return null;
  return <div role="status" className="mx-auto flex max-w-md items-center justify-center gap-2 bg-[#F5DDE5] px-4 py-2 text-[11px] leading-6 text-[#80465D]">
    {waiting ? <button type="button" disabled={updating} onClick={() => { setUpdating(true); window.dispatchEvent(new Event("love-app-update")); waiting.postMessage({ type: "SKIP_WAITING" }); }} className="flex min-h-9 items-center gap-2"><RefreshCw size={13} /> {updating ? "Updating…" : "A fresh version is ready · Refresh"}</button> : <><Download size={13} className="shrink-0" /> {notice}</>}
  </div>;
}
