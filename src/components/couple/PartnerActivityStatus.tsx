import { useEffect, useState } from "react";
import { partnerName, useCouple } from "../../lib/couple/context";
import { activityLabel } from "../../lib/couple/receipts";

export function PartnerActivityStatus() {
  const shared = useCouple();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  if (!shared.snapshot || !shared.user) return null;
  const couple = shared.snapshot.couple;
  const partner =
    shared.user.id === couple.partner_a ? couple.partner_b : couple.partner_a;
  const status = shared.readOnly
    ? { online: false, text: "Activity unavailable offline" }
    : shared.partnerActivity
      ? activityLabel(shared.partnerActivity, now)
      : {
          online: false,
          text:
            shared.activityStatus === "checking"
              ? "Checking activity…"
              : "Activity unavailable",
        };

  return (
    <p
      className="mt-2 flex items-center gap-1.5 text-[10px] text-[#986975]"
      title="Online means the app was recently connected and visible. Background status can take about a minute to update."
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${status.online ? "bg-emerald-500" : "bg-[#CBB5BE]"}`}
      />
      {partnerName(couple, partner)} · {status.text}
    </p>
  );
}
