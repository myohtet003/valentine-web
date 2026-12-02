import { Outlet, Link, useLocation, Navigate } from "react-router-dom";
import { Heart, Grid2X2, Album, HeartPulse } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useCouple } from "../lib/couple/context";
import { CoupleAccess, CoupleStatus } from "../components/couple/CoupleAccess";

// Tailwind class တွေကို merge လုပ်ဖို့ helper
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MainLayout() {
  const location = useLocation();
  const shared = useCouple();

  // localStorage ကနေ Auth Status ကို စစ်မယ်
  const isAuthenticated = shared.configured ? !!shared.user && !!shared.snapshot : localStorage.getItem("is_auth") === "true";

  const tabs = [
    { name: "Today", path: "/", icon: Heart },
    { name: "Scrapbook", path: "/scrapbook", icon: Album },
    { name: "Memories", path: "/memory", icon: Grid2X2 },
    { name: "LoveScore", path: "/lovescore", icon: HeartPulse },
  ];

  // --- Security Check ---
  // အကယ်၍ Lock မပွင့်သေးဘဲ /audio သို့မဟုတ် /memory ကို သွားရင် Dashboard (/) ဆီ ပြန်ပို့မယ်
  if (shared.configured && !isAuthenticated) return <CoupleAccess />;

  if (!isAuthenticated && location.pathname !== "/") {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[#FFF0F3] pb-24">
      {/* ညာဘက်မှာ ပေါ်မယ့် Content များ */}
      <div className="max-w-md mx-auto">
        {shared.configured && <CoupleStatus />}
        <Outlet />
      </div>

      {/* --- Bottom Tab Bar Logic --- */}
      {/* Authenticated ဖြစ်မှသာ Tab Bar ကို ပြမယ် */}
      {isAuthenticated && (
        <nav aria-label="Main navigation" className="fixed bottom-3 left-3 right-3 mx-auto max-w-md rounded-[28px] border border-white/90 bg-white/90 px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_8px_36px_-12px_#A4133C55] backdrop-blur-xl flex justify-around items-center z-50">
          {tabs.map((tab) => {
            const isActive = location.pathname === tab.path || (tab.path === "/memory" && location.pathname === "/birthday-memories");
            const Icon = tab.icon;

            return (
              <Link
                key={tab.path}
                to={tab.path}
                aria-current={isActive ? "page" : undefined}
                className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl py-1 relative group focus-visible:outline-2 focus-visible:outline-[#C9184A]"
              >
                <div
                  className={cn(
                    "p-2 rounded-2xl transition-all duration-300",
                    isActive
                      ? "bg-pink-100"
                      : "bg-transparent group-active:scale-90",
                  )}
                >
                  <Icon
                    size={24}
                    className={cn(
                      "transition-colors",
                      isActive
                        ? "text-[#FF4D6D] fill-[#FF4D6D]"
                        : "text-[#C9184A]",
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-tighter transition-colors",
                    isActive ? "text-[#FF4D6D]" : "text-[#C9184A]",
                  )}
                >
                  {tab.name}
                </span>

                {/* Active ဖြစ်ရင် အပေါ်က အစက်လေး */}
                {isActive && (
                  <div className="absolute -top-1 w-1 h-1 bg-[#FF4D6D] rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
