import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Heart, HeartHandshake, History, RotateCcw, Sparkles } from "lucide-react";
import { BearCouple } from "../components/lovescore/BearCouple";
import { partnerName, useCouple } from "../lib/couple/context";

function readScore(key: string) {
  const value = Number(localStorage.getItem(key));
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

const moods = [
  { title: "မောင့်ကို စိတ်တော်တော်ဆိုးနေပြီ", message: "ချော့ဖို့သာ ပြင်ထားလိုက် ဟွန့်။", note: "A little extra tenderness, please", bubble: "ချော့ပေးနော် 🥺" },
  { title: "ချစ်ပေမယ့် စိတ်ကောက်တယ်", message: "မောင့်ဆီက အချော့လေး စောင့်နေတယ်နော်။", note: "Even little clouds need a cuddle", bubble: "ဟွန့်… 🤍" },
  { title: "မောင်နဲ့ဆို ပျော်တယ်", message: "သာမန်နေ့လေးလည်း မောင်နဲ့ဆို ထူးခြားပါတယ်။", note: "My favourite place is beside you", bubble: "အနားမှာ နေပေးနော် ♡" },
  { title: "မောင့်ကို အရမ်းချစ်တယ်", message: "လိမ္မာနေလို့ အရမ်းသဘောကျတယ်။", note: "A little closer, a little more in love", bubble: "ဖက်ထားမယ်နော် 💕" },
  { title: "မ့ရဲ့ အလိမ္မာလေး", message: "ဒီနေ့တော့ မောင့်ကို ပိုပိုချစ်နေပြီ။", note: "You, me, and all this love", bubble: "အများကြီး ချစ်တယ် 💗" },
];

export default function LoveScoreApp() {
  const shared = useCouple();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);
  const [localGoodScore, setGoodScore] = useState(() => readScore("romantic_good_score"));
  const [localBadScore, setBadScore] = useState(() => readScore("romantic_bad_score"));
  const [reaction, setReaction] = useState<{ id: number; kind: "love" | "pout" } | null>(null);
  const reducedMotion = useReducedMotion();
  const goodScore = shared.configured ? shared.snapshot?.score.good ?? 0 : localGoodScore;
  const badScore = shared.configured ? shared.snapshot?.score.bad ?? 0 : localBadScore;
  const difference = goodScore - badScore;
  const moodIndex = difference <= -4 ? 0 : difference < 0 ? 1 : difference <= 2 ? 2 : difference <= 6 ? 3 : 4;
  const mood = moods[moodIndex];
  const meter = Math.max(10, Math.min(100, 50 + difference * 8));

  useEffect(() => { localStorage.setItem("romantic_good_score", String(localGoodScore)); }, [localGoodScore]);
  useEffect(() => { localStorage.setItem("romantic_bad_score", String(localBadScore)); }, [localBadScore]);
  useEffect(() => {
    if (!reaction) return;
    const timer = window.setTimeout(() => setReaction(null), 1800);
    return () => window.clearTimeout(timer);
  }, [reaction]);

  const addScore = async (kind: "love" | "pout") => {
    if (busyRef.current) return;
    busyRef.current = true;
    setPending(true);
    setError("");
    try {
      if (shared.configured) await shared.addScore(kind);
      else if (kind === "love") setGoodScore((previous) => previous + 1);
      else setBadScore((previous) => previous + 1);
      setReaction((previous) => ({ id: (previous?.id ?? 0) + 1, kind }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t save your score. Please try again.");
    } finally { busyRef.current = false; setPending(false); }
  };

  const reset = async () => {
    if (busyRef.current) return;
    if (!window.confirm(shared.configured ? "Reset both of your shared scores to zero and start fresh?" : "အမှတ်တွေကို တကယ် အစက ပြန်စမှာလားဟင်? 🥺")) return;
    busyRef.current = true;
    setPending(true);
    setError("");
    try {
      if (shared.configured) await shared.resetScore();
      else { setGoodScore(0); setBadScore(0); }
      setReaction(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t reset your score. Please try again.");
    } finally { busyRef.current = false; setPending(false); }
  };

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#FFF0F3] px-5 pb-12 pt-9 text-[#693D48]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_0%_30%,#FFDCE5_0%,transparent_55%),radial-gradient(ellipse_at_100%_75%,#F3D6C6_0%,transparent_50%)]" />
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white bg-white/60 px-4 py-2 text-[9px] font-bold uppercase tracking-[3px]"><Heart size={12} className="text-[#C75C7A]" /> Our little love diary</span>
        <h1 className="mt-4 font-serif text-4xl leading-tight">Love, in little things.</h1>
        <p lang="my" className="mt-3 text-xs leading-6 text-[#986975]">ချစ်တာလေးတွေလည်း မှတ်ထားမယ်၊ စိတ်ကောက်တာလေးတွေလည်း ချော့ကြမယ်။</p>
      </header>

      <section aria-label="Our mood today" className="relative mt-7 rounded-t-[100px] rounded-b-[34px] border border-white bg-white/50 px-4 pb-7 pt-6 shadow-[0_20px_60px_-30px_#B8657B66]">
        <div className="relative">
          <motion.div key={moodIndex} initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-fit max-w-full rounded-2xl border border-[#EBD2D7] bg-white/90 px-4 py-2 text-center text-xs leading-6 text-[#9D5269] shadow-sm">{mood.bubble}</motion.div>
          <BearCouple upset={difference < 0} delighted={difference >= 3} />
          <AnimatePresence>
            {reaction && <motion.div key={reaction.id} role="status" initial={{ opacity: 0, y: reducedMotion ? 0 : 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: reducedMotion ? 0 : -15 }} className="absolute bottom-3 left-1/2 w-max max-w-full -translate-x-1/2 rounded-full bg-[#FFF9FB] px-4 py-2 text-xs text-[#A74968] shadow-md">{reaction.kind === "love" ? "အာဘွား… ချစ်တယ်နော် 💋" : "မောင် ချော့ပေးမယ်နော် 🥺"}</motion.div>}
          </AnimatePresence>
          {!reducedMotion && reaction?.kind === "love" && <div aria-hidden="true" className="pointer-events-none absolute inset-0">{Array.from({ length: 7 }, (_, index) => <motion.span key={`${reaction.id}-${index}`} className="absolute bottom-10 text-xl text-[#D76587]" style={{ left: `${12 + index * 12}%` }} initial={{ y: 0, opacity: 0, scale: 0.5 }} animate={{ y: -140 - (index % 3) * 20, opacity: [0, 1, 0], scale: 1, rotate: index % 2 ? 20 : -20 }} transition={{ duration: 1.5, delay: index * 0.04 }}>♥</motion.span>)}</div>}
        </div>
        <div className="text-center" aria-live="polite">
          <h2 lang="my" className="text-xl font-bold leading-9 text-[#8D3F58]">{mood.title}</h2>
          <p lang="my" className="mt-2 text-xs leading-7 text-[#986975]">{mood.message}</p>
        </div>
        <div className="mx-3 mt-6">
          <div className="mb-2 flex justify-between text-[9px] font-semibold uppercase tracking-[2px] text-[#9D6373]"><span>Our cuddle meter</span><Heart size={12} /></div>
          <div role="meter" aria-label="Our cuddle meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={meter} aria-valuetext={mood.title} className="h-2.5 overflow-hidden rounded-full bg-[#EFDCE1]">
            <motion.div animate={{ width: `${meter}%` }} transition={{ duration: reducedMotion ? 0 : 0.6 }} className="h-full rounded-full bg-gradient-to-r from-[#EAB7C3] to-[#C35E7D]" />
          </div>
          <p className="mt-3 text-center font-serif text-xs italic text-[#A36E7D]">{mood.note}</p>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <ScoreCard label="ချစ်စရာလေးတွေ" value={goodScore} symbol="♡" reducedMotion={!!reducedMotion} />
        <ScoreCard label="စိတ်ကောက်မိတာလေးတွေ" value={badScore} symbol="☁" reducedMotion={!!reducedMotion} />
      </div>
      <p role="status" className="mt-4 text-center text-xs text-[#986975]">{shared.configured ? "One shared score · both of you can add love or ask for care" : "Saved on this device only · shared space not connected"}</p>
      {error && <p role="alert" className="mt-3 text-sm text-[#A4133C]">{error}</p>}
      <div className="mt-5 space-y-3">
        <motion.button type="button" disabled={pending} onClick={() => { void addScore("love"); }} whileTap={reducedMotion ? undefined : { scale: 0.97 }} className="flex w-full items-center gap-3 rounded-[22px] bg-[#AE506D] p-4 text-left text-white shadow-lg shadow-[#AE506D]/20 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#AE506D]">
          <span className="rounded-2xl bg-white/15 p-3"><Heart size={22} /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-6">ချစ်စရာကောင်းလို့ အမှတ်ပေးမယ်</span><span className="mt-1 block text-[10px] tracking-wide text-white/75">A little love for you</span></span><span className="text-lg">+1</span>
        </motion.button>
        <motion.button type="button" disabled={pending} onClick={() => { void addScore("pout"); }} whileTap={reducedMotion ? undefined : { scale: 0.97 }} className="flex w-full items-center gap-3 rounded-[22px] border border-[#E4C5CD] bg-white/70 p-4 text-left text-[#8D5366] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#AE506D]">
          <span className="rounded-2xl bg-[#F7E7EC] p-3"><HeartHandshake size={22} /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-6">စိတ်ကောက်တယ်၊ ချော့ပေးပါ</span><span className="mt-1 block text-[10px] tracking-wide text-[#986975]">I need a little extra care</span></span><span className="text-lg">−1</span>
        </motion.button>
      </div>
      {pending && <p role="status" className="mt-3 text-center text-xs text-[#986975]">Saving to our space…</p>}
      {shared.snapshot && <details className="group mt-4 rounded-2xl border border-white bg-white/65 px-4" aria-label="Recent shared score changes">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl text-xs text-[#95556E] focus-visible:outline-2 focus-visible:outline-[#AE506D] [&::-webkit-details-marker]:hidden"><History size={14} /> Recent changes <ChevronDown size={14} className="ml-auto transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
        <div className="max-h-44 overflow-y-auto overscroll-contain pb-3">
          {shared.snapshot.events.length === 0 && <p className="py-2 text-xs text-[#986975]">A fresh start, together. ♡</p>}
          <ol className="space-y-2">{shared.snapshot.events.map((entry) => <li key={entry.id} className="border-t border-pink-100 pt-2 text-[11px] leading-5 text-[#986975]"><span className="font-semibold text-[#95556E]">{partnerName(shared.snapshot!.couple, entry.actor_id)}</span> {entry.kind === "love" ? "added love · +1 ♡" : "asked for care · −1"}<time dateTime={entry.created_at} className="block text-[9px]">{new Date(entry.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time></li>)}</ol>
        </div>
      </details>}
      <footer className="mt-7 text-center">
        <p className="flex items-center justify-center gap-2 font-serif text-xs italic text-[#986975]"><Sparkles size={12} /> Every mood, still you.</p>
        <button type="button" disabled={pending} onClick={() => { void reset(); }} className="mx-auto mt-3 flex min-h-11 items-center gap-2 rounded-full px-4 text-[11px] text-[#8D5366] underline decoration-[#D9B9C3] underline-offset-4 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#AE506D]"><RotateCcw size={12} /> Reset အမှတ်များ</button>
      </footer>
    </div>
  );
}

function ScoreCard({ label, value, symbol, reducedMotion }: { label: string; value: number; symbol: string; reducedMotion: boolean }) {
  return (
    <div className="rounded-[24px] border border-white bg-white/65 px-3 py-4 text-center">
      <span aria-hidden="true" className="text-lg text-[#BE7B90]">{symbol}</span>
      <p className="mt-1 text-[11px] font-medium leading-6 text-[#986975]">{label}</p>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p key={value} initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reducedMotion ? 0 : -10 }} className="mt-1 font-serif text-4xl text-[#8D3F58]">{value}</motion.p>
      </AnimatePresence>
    </div>
  );
}
