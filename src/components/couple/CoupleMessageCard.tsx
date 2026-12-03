import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, CheckCheck, LoaderCircle, Pencil, Trash2, X } from "lucide-react";
import { useCouple } from "../../lib/couple/context";
import type { CoupleMessage } from "../../lib/couple/context";
import { useSeenReceipt } from "../../lib/couple/useSeenReceipt";

export function CoupleMessageCard({ message, own, name }: { message: CoupleMessage; own: boolean; name: string }) {
  const shared = useCouple();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.body);
  const [revision, setRevision] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const busyRef = useRef(false);
  const elementRef = useRef<HTMLElement>(null);
  useSeenReceipt(elementRef, message, own);

  const beginEdit = () => {
    setDraft(message.body);
    setRevision(message.edited_at ?? null);
    setEditing(true);
    setConfirmDelete(false);
    setError("");
    setStatus("");
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busyRef.current || !draft.trim()) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      await shared.editMessage(message.id, draft, revision);
      setEditing(false);
      setStatus("Note updated for both of you.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t edit this note. Your changes are still here.");
    } finally { setBusy(false); busyRef.current = false; }
  };

  const remove = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      await shared.deleteMessage(message.id);
      setEditing(false);
      setConfirmDelete(false);
      setStatus("Note deleted for both of you.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t delete this note. Please retry.");
    } finally { setBusy(false); busyRef.current = false; }
  };

  return (
    <article ref={elementRef} className={`max-w-[95%] rounded-2xl px-3 py-2 ${own ? "ml-auto rounded-br-sm bg-[#F5DDE5]" : "rounded-bl-sm border border-pink-100 bg-white"}`}>
      <p className="mb-1 text-[10px] font-semibold text-[#A35E76]">{name}</p>
      {message.deleted_at ? <p className="text-xs italic leading-6 text-[#986975]">This note was deleted.</p> : editing ? <form onSubmit={save}>
        <label htmlFor={`edit-${message.id}`} className="sr-only">Edit your note</label>
        <textarea id={`edit-${message.id}`} autoFocus required maxLength={2000} disabled={busy} value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} className="w-full resize-y rounded-xl border border-pink-100 bg-white p-2 text-base leading-6 text-[#80465D] focus:outline-[#B56C84]" />
        <div className="mt-1 flex items-center justify-end gap-1">
          <span className="mr-auto text-[9px] text-[#986975]">{draft.length}/2000</span>
          <button aria-label={busy ? "Saving changes" : "Save changes"} title="Save changes" disabled={busy || !draft.trim() || shared.readOnly} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#AE506D] text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AE506D]">{busy ? <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" /> : <Check size={16} />}</button>
          <button type="button" aria-label="Cancel edit" title="Cancel edit" disabled={busy} onClick={() => { setEditing(false); setError(""); }} className="flex h-9 w-9 items-center justify-center rounded-full text-[#95556E] hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#AE506D]"><X size={16} /></button>
        </div>
      </form> : <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[#80465D]">{message.body}</p>}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-[9px] text-[#A07182]">
        <span><time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time>{message.edited_at && !message.deleted_at && <span> · Edited</span>}
          {own && !message.deleted_at && <span className={`mt-0.5 flex items-center gap-1 ${message.read_at ? "text-[#A63E69]" : "text-[#A07182]"}`} title={message.read_at ? `Seen ${new Date(message.read_at).toLocaleString()}` : message.delivered_at ? `Received on your partner’s device ${new Date(message.delivered_at).toLocaleString()}` : "Saved to your shared space; not yet received on your partner’s device"}>
            {message.read_at || message.delivered_at ? <CheckCheck size={12} /> : <Check size={12} />}{message.read_at ? "Seen" : message.delivered_at ? "Delivered" : "Sent"}
          </span>}
        </span>
        {own && !message.deleted_at && !editing && !confirmDelete && <div className="flex">
          <button type="button" aria-label="Edit note" title="Edit note" disabled={busy || shared.readOnly} onClick={beginEdit} className="flex h-8 w-8 items-center justify-center rounded-full text-[#95556E] hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#AE506D]"><Pencil size={13} /></button>
          <button type="button" aria-label="Delete note" title="Delete note" disabled={busy || shared.readOnly} onClick={() => { setConfirmDelete(true); setError(""); setStatus(""); }} className="flex h-8 w-8 items-center justify-center rounded-full text-[#95556E] hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#AE506D]"><Trash2 size={13} /></button>
        </div>}
      </div>
      {confirmDelete && !message.deleted_at && <div className="mt-2 flex items-center gap-2 border-t border-[#DDBDC9] pt-2">
        <p className="flex-1 text-[11px] leading-5 text-[#80465D]">Delete for both? This can’t be undone.</p>
        <div className="flex shrink-0 gap-1">
          <button type="button" aria-label={busy ? "Deleting note" : "Confirm delete for both"} title="Delete for both" disabled={busy || shared.readOnly} onClick={() => { void remove(); }} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#AE506D] text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AE506D]">{busy ? <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" /> : <Trash2 size={14} />}</button>
          <button type="button" aria-label="Keep note" title="Keep note" disabled={busy} onClick={() => setConfirmDelete(false)} className="flex h-9 w-9 items-center justify-center rounded-full text-[#95556E] hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#AE506D]"><X size={16} /></button>
        </div>
      </div>}
      {error && <p role="alert" className="mt-3 text-xs leading-6 text-[#A4133C]">{error}</p>}
      {status && <p role="status" className="sr-only">{status}</p>}
    </article>
  );
}
