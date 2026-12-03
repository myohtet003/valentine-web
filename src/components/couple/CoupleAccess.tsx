import { useState } from "react";
import type { FormEvent } from "react";
import { Heart, LogOut, RefreshCw, WifiOff } from "lucide-react";
import { supabase } from "../../lib/couple/client";
import { partnerName, useCouple } from "../../lib/couple/context";
import { withConnectionDeadline } from "../../lib/couple/connection";

export function CoupleAccess() {
  const shared = useCouple();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const login = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    try {
      const client = supabase;
      if (!navigator.onLine) throw new Error("Connect to the internet or enable your VPN to sign in for the first time.");
      const result = await withConnectionDeadline(() => client.auth.signInWithPassword({ email: email.trim(), password }));
      if (result.error) throw result.error;
      setPassword("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t sign in. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF0F3] px-6 text-[#80465D]">
      <section className="w-full max-w-sm rounded-[32px] border border-white bg-white/75 p-7 shadow-xl shadow-pink-100">
        <Heart className="mx-auto mb-4 text-[#B56C84]" size={32} />
        <h1 className="text-center font-serif text-3xl">Just the two of us.</h1>
        <p className="mt-3 text-center text-sm leading-7 text-[#A07182]">{shared.loading ? "Opening our shared little world…" : shared.user ? "We can’t reach your shared space yet. Connect or enable your VPN, then try again. After one successful visit, saved content will be available offline." : "Sign in to share your notes, photos, and little moments. Your first sign-in needs a working connection."}</p>
        {!shared.user && !shared.loading && <form onSubmit={login} className="mt-6 space-y-4">
          <label className="block text-xs">Email<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-pink-100 bg-white p-3 text-base" /></label>
          <label className="block text-xs">Password<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-pink-100 bg-white p-3 text-base" /></label>
          <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[#AE506D] text-sm font-semibold text-white disabled:opacity-50">{busy ? "Opening…" : "Open our space"}</button>
        </form>}
        {(error || shared.error) && <p role="alert" className="mt-4 text-sm leading-6 text-[#A4133C]">{error || shared.error}</p>}
        {shared.user && <div className="mt-5 flex justify-center gap-5 text-sm"><button type="button" onClick={shared.retry} className="min-h-11 underline">Try again</button><button type="button" onClick={() => { void shared.signOut().catch((failure: Error) => setError(failure.message)); }} className="min-h-11 underline">Sign out</button></div>}
        {shared.loading && <p role="status" className="mt-5 text-center text-xs">Connecting…</p>}
      </section>
    </div>
  );
}

export function CoupleStatus() {
  const shared = useCouple();
  const [error, setError] = useState("");
  if (!shared.user || !shared.snapshot) return null;

  return (
    <aside aria-label="Shared space status" className="px-5 pt-4 text-[11px] text-[#986975]">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">{shared.readOnly ? <WifiOff size={12} /> : <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#B56C84]" />}{partnerName(shared.snapshot.couple, shared.user.id)} · {shared.readOnly ? "Offline · saved copy" : shared.syncStatus}</span>
        <button type="button" onClick={() => { void shared.signOut().catch((failure: Error) => setError(failure.message)); }} className="flex min-h-11 items-center gap-1.5"><LogOut size={12} /> Sign out</button>
      </div>
      {shared.readOnly && <div role="status" className="mb-3 rounded-2xl border border-[#E7C7D2] bg-white/65 px-3 py-2 leading-6">Your saved memories are here. Reconnect or enable your VPN to send notes and sync changes.{shared.lastSyncedAt && <span className="block text-[10px]">Last synced {new Date(shared.lastSyncedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>}<button type="button" onClick={shared.retry} className="flex min-h-9 items-center gap-1.5 underline"><RefreshCw size={12} /> Retry connection</button></div>}
      {shared.cacheWarning && <p role="status" className="pb-2 leading-6">{shared.cacheWarning}</p>}
      {(error || (shared.error && !shared.readOnly)) && <p role="alert" className="pb-3 leading-6">{error || shared.error} <button type="button" onClick={shared.retry} className="underline">Retry sync</button></p>}
    </aside>
  );
}
