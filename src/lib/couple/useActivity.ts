import { useEffect, useRef, useState } from "react";
import type { PartnerActivity } from "./context";
import { supabase } from "./client";
import { withConnectionDeadline } from "./connection";

export function useActivity(userId: string | undefined, coupleId: string | undefined, enabled: boolean) {
  const [result, setResult] = useState<{ scope: string; activity: PartnerActivity | null; status: "available" | "unavailable" } | null>(null);
  const deviceRef = useRef(crypto.randomUUID());
  const sequenceRef = useRef(0);
  const scope = `${coupleId}:${userId}`;

  useEffect(() => {
    const client = supabase;
    if (!client || !userId || !coupleId || !enabled) return;
    let active = true;
    let running = false;
    const touch = async (foreground: boolean) => {
      const sequence = ++sequenceRef.current;
      return withConnectionDeadline(async (signal) => {
        const response = await client.rpc("touch_couple_activity", { target: coupleId, device: deviceRef.current, active_now: foreground, activity_sequence: sequence }).abortSignal(signal);
        if (response.error) throw new Error(response.error.message);
      });
    };
    const foreground = () => !document.hidden && document.hasFocus() && navigator.onLine;
    const tick = async () => {
      if (running || !foreground()) return;
      running = true;
      try {
        const [, response] = await Promise.all([
          touch(true),
          withConnectionDeadline(async (signal) => {
            const response = await client.rpc("get_partner_activity", { target: coupleId }).abortSignal(signal);
            if (response.error) throw new Error(response.error.message);
            const activity = response.data;
            if (!activity || typeof activity.online !== "boolean" || typeof activity.server_now !== "string") throw new Error("Activity unavailable");
            return activity as Omit<PartnerActivity, "fetchedAt">;
          }),
        ]);
        if (active) setResult({ scope, activity: { ...response, fetchedAt: Date.now() }, status: "available" });
      } catch {
        if (active) setResult({ scope, activity: null, status: "unavailable" });
      } finally { running = false; }
    };
    const onActivity = () => {
      if (foreground()) void tick();
      else if (navigator.onLine) void touch(false).catch(() => {});
    };
    const onLeave = () => { if (navigator.onLine) void touch(false).catch(() => {}); };
    void tick();
    const interval = window.setInterval(() => { void tick(); }, 15000);
    document.addEventListener("visibilitychange", onActivity);
    window.addEventListener("focus", onActivity);
    window.addEventListener("blur", onLeave);
    window.addEventListener("pagehide", onLeave);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onActivity);
      window.removeEventListener("focus", onActivity);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("pagehide", onLeave);
      if (navigator.onLine) void touch(false).catch(() => {});
    };
  }, [userId, coupleId, enabled, scope]);

  return {
    partnerActivity: enabled && result?.scope === scope ? result.activity : null,
    activityStatus: (!enabled ? "unavailable" : result?.scope === scope ? result.status : "checking") as "checking" | "available" | "unavailable",
  };
}
