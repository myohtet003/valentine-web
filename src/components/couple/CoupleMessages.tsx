import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDown, ArrowUp, Heart, LoaderCircle, Send } from "lucide-react";
import { partnerName, useCouple } from "../../lib/couple/context";
import { CoupleMessageCard } from "./CoupleMessageCard";
import { draftKey } from "../../lib/couple/offline";
import { PartnerActivityStatus } from "./PartnerActivityStatus";
import { NotificationSettings } from "./NotificationSettings";

export function CoupleMessages() {
  const shared = useCouple();
  const savedDraftKey = shared.user ? draftKey(shared.user.id) : null;
  const [draft, setDraft] = useState(() => {
    try { return savedDraftKey ? localStorage.getItem(savedDraftKey) ?? "" : ""; } catch { return ""; }
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const requestRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const followRef = useRef(true);
  const connected = !!shared.snapshot && !!shared.user;
  const latestMessage = shared.snapshot?.messages.at(-1)?.id;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("open") !== "notes" || !connected) return;
    const frame = window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
      params.delete("open");
      const query = params.toString();
      window.history.replaceState(window.history.state, "", window.location.pathname + (query ? `?${query}` : "") + window.location.hash);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [connected]);

  const updateDraft = (value: string) => {
    setDraft(value);
    requestRef.current = null;
    setSent(false);
    if (!savedDraftKey) return;
    try {
      if (value) localStorage.setItem(savedDraftKey, value);
      else localStorage.removeItem(savedDraftKey);
    } catch { setError("Your browser couldn’t save this draft for later. Keep this page open until you can send it."); }
  };

  useEffect(() => {
    const list = listRef.current;
    if (list && followRef.current) list.scrollTop = list.scrollHeight;
  }, [latestMessage, shared.messagesLoading]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || busyRef.current || !connected || shared.readOnly) return;
    busyRef.current = true;
    setSending(true);
    setError("");
    setSent(false);
    requestRef.current ??= crypto.randomUUID();
    try {
      await shared.sendMessage(requestRef.current, draft);
      followRef.current = true;
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
      updateDraft("");
      requestRef.current = null;
      setSent(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t send. Your message is still here to retry.");
    } finally { setSending(false); busyRef.current = false; }
  };

  return (
    <section ref={sectionRef} className="scroll-mt-4 rounded-[26px] border border-white bg-white/75 p-4 shadow-xl shadow-pink-100/60" aria-labelledby="couple-messages-title">
      <p className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[3px] text-[#AE6B7F]"><Heart size={13} /> Little notes, just for us</p>
      <h2 id="couple-messages-title" className="mt-2 font-serif text-2xl text-[#80465D]">Leave a little love.</h2>
      <PartnerActivityStatus />
      <NotificationSettings />
      <p lang="my" className="mt-1 text-xs leading-6 text-[#A07182]">ပြောချင်တာလေးတွေ ဒီမှာ ရေးထားပေးနော်။</p>
      {!connected ? <p role="status" className="mt-5 rounded-2xl bg-[#FFF0F3] p-4 text-sm leading-7 text-[#986975]">Your shared notes aren’t connected yet. Once your couple space is connected, you can send notes to each other here.</p> : <>
        {(shared.hasOlderMessages || shared.viewingHistory || shared.messagesLoading) && <div className="mt-2 flex items-center justify-between text-[#986975]">
          <span className="text-[10px]">{shared.viewingHistory ? "Earlier notes" : "Recent notes"}</span>
          <div className="flex gap-1">
            {(shared.hasOlderMessages || shared.messagesLoading) && <button type="button" aria-label="Load older messages" title="Load older messages" disabled={shared.readOnly || sending || shared.messagesLoading || !shared.hasOlderMessages} onClick={() => { followRef.current = true; shared.loadOlderMessages(); }} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F5DDE5] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#AE506D]">{shared.messagesLoading ? <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" /> : <ArrowUp size={15} />}</button>}
            {shared.viewingHistory && <button type="button" aria-label="Back to latest messages" title="Back to latest messages" disabled={shared.readOnly || sending || shared.messagesLoading} onClick={() => { followRef.current = true; shared.showLatestMessages(); }} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F5DDE5] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#AE506D]"><ArrowDown size={15} /></button>}
          </div>
        </div>}
        <div ref={listRef} onScroll={(event) => { const list = event.currentTarget; followRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 64; setAtBottom(followRef.current); }} aria-busy={shared.messagesLoading} className="my-3 max-h-80 space-y-2 overflow-y-auto overscroll-contain rounded-2xl bg-[#FFF9FB] p-2" aria-label={shared.viewingHistory ? "Older notes, 20 at a time" : "Latest 20 notes"}>
          {shared.snapshot!.messages.length === 0 && <p className="py-6 text-center text-xs italic text-[#A07182]">Your first little note starts here. ♡</p>}
          {shared.snapshot!.messages.map((message) => {
            const own = message.sender_id === shared.user!.id;
            return <CoupleMessageCard key={message.id} message={message} own={own} name={own ? "You" : partnerName(shared.snapshot!.couple, message.sender_id)} />;
          })}
        </div>
        {!atBottom && <button type="button" aria-label={shared.viewingHistory ? "Bottom of this page" : "Jump to latest message"} title="Jump to bottom" onClick={() => { followRef.current = true; setAtBottom(true); if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }} className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#F5DDE5] text-[#95556E] focus-visible:outline-2 focus-visible:outline-[#AE506D]"><ArrowDown size={15} /></button>}
        <form onSubmit={send} className="mt-2">
          <label htmlFor="love-message" className="sr-only">A note for {partnerName(shared.snapshot!.couple, shared.user!.id === shared.snapshot!.couple.partner_a ? shared.snapshot!.couple.partner_b : shared.snapshot!.couple.partner_a)}</label>
          <div className="flex items-end gap-2 rounded-2xl border border-pink-100 bg-white p-2 focus-within:ring-1 focus-within:ring-[#B56C84]">
            <textarea id="love-message" required maxLength={2000} disabled={sending} value={draft} onChange={(event) => updateDraft(event.target.value)} rows={2} placeholder="မ့ကို ပြောချင်တာလေး…" className="max-h-32 min-w-0 flex-1 resize-none bg-transparent px-1 py-1 text-base leading-6 text-[#80465D] focus:outline-none disabled:opacity-60" />
            <button aria-label={shared.readOnly ? "Reconnect to send this draft" : sending ? "Sending note" : "Send note"} title={shared.readOnly ? "Reconnect to send" : "Send note"} disabled={sending || !draft.trim() || shared.readOnly} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#AE506D] text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AE506D]">{sending ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" /> : <Send size={16} />}</button>
          </div>
          {draft.length > 0 && <p className="mt-1 text-right text-[9px] text-[#AD7989]">{shared.readOnly ? "Offline draft · reconnect to send · " : ""}{draft.length}/2000</p>}
        </form>
      </>}
      {error && <p role="alert" className="mt-3 text-sm leading-6 text-[#A4133C]">{error}</p>}
      {sent && <p role="status" className="sr-only">Your note was saved to your shared space. ♡</p>}
    </section>
  );
}
