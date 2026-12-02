import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, Pause, Play, X } from "lucide-react";

interface Memory {
  id: string;
  title: string;
  image: string;
  hiddenMessage: string;
}

export function MemoryAlbum({ memories }: { memories: Memory[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(!document.hidden);
  const albumRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const running = autoplay && !hovered && !focused && !noteOpen && visible && pageVisible;
  const memory = memories[activeIndex];

  useEffect(() => {
    const album = albumRef.current;
    if (!album) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(album);
    const updateVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!running || memories.length < 2) return;
    const timer = window.setTimeout(() => setActiveIndex((previous) => (previous + 1) % memories.length), 7000);
    return () => window.clearTimeout(timer);
  }, [running, activeIndex, memories.length]);

  const selectMemory = (index: number) => {
    setAutoplay(false);
    setNoteOpen(false);
    setActiveIndex((index + memories.length) % memories.length);
  };

  const toggleNote = () => {
    setAutoplay(false);
    setNoteOpen((previous) => !previous);
  };

  return (
    <section
      ref={albumRef}
      aria-label="Our memory album"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      className="relative"
    >
      <div className="mb-7 flex items-center justify-between px-1">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[3px] text-[#AE6B7F]">Little moments, forever ours</p>
          <h2 className="mt-2 font-serif text-2xl text-[#793F54]">The chapters of us</h2>
        </div>
        <span className="font-serif text-sm italic text-[#AD7989]">0{activeIndex + 1} / 0{memories.length}</span>
      </div>

      <div className="relative mx-auto w-[88%] pt-5 pb-7" style={{ perspective: 1200 }}>
        {[2, 1].map((offset) => (
          <div key={offset} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-7 top-5 rounded-[8px] border border-[#EBD9D9] bg-[#FFFCF6] p-2 shadow-md" style={{ transform: `rotate(${offset === 2 ? -6 : 5}deg) translateY(${offset * 3}px)` }}>
            <img src={memories[(activeIndex + offset) % memories.length].image} alt="" className="h-[78%] w-full object-cover opacity-35" />
          </div>
        ))}
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={memory.id}
            type="button"
            onClick={toggleNote}
            aria-expanded={noteOpen}
            aria-controls="memory-love-note"
            aria-label={`${memory.title}. ${noteOpen ? "Close" : "Read"} our memory note`}
            initial={{ opacity: 0, rotateY: reducedMotion ? 0 : -14, rotate: reducedMotion ? 0 : -4, y: reducedMotion ? 0 : 16 }}
            animate={{ opacity: 1, rotateY: 0, rotate: -1, y: 0 }}
            exit={{ opacity: 0, rotateY: reducedMotion ? 0 : 18, rotate: reducedMotion ? 0 : 5, y: reducedMotion ? 0 : -12 }}
            transition={{ duration: reducedMotion ? 0 : 0.55, ease: "easeInOut" }}
            className="group relative block w-full rounded-[8px] border border-[#EFE1DD] bg-[#FFFEFA] p-2.5 pb-5 text-left shadow-[0_16px_32px_-12px_#8D536655] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A64E6B]"
          >
            <span aria-hidden="true" className="absolute -top-3 left-1/2 z-10 h-7 w-24 -translate-x-1/2 -rotate-3 border-x border-white/30 bg-[#EFC7CD]/80 shadow-sm" />
            <div className="relative overflow-hidden bg-[#F3E6DF]">
              <img src={memory.image} alt={memory.title} className="aspect-[4/5] w-full object-cover" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#4E2837]/35 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 rounded-full border border-white/50 bg-white/85 px-3 py-1 text-[9px] uppercase tracking-[2px] text-[#83465D]">Chapter 0{activeIndex + 1}</span>
              <span aria-hidden="true" className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF0F3]/90 text-[#B35D78]"><Heart size={17} strokeWidth={1.5} /></span>
            </div>
            <p className="px-2 pt-4 font-serif text-xl leading-snug text-[#793F54]">{memory.title}</p>
            <p className="mt-2 px-2 text-[10px] italic tracking-wide text-[#AD7989]">A photo, a thousand feelings. Tap to read ♡</p>
          </motion.button>
        </AnimatePresence>
      </div>

      <div id="memory-love-note">
        <AnimatePresence initial={false}>
          {noteOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.35 }} className="overflow-hidden">
              <div className="relative mb-6 rounded-[24px] border border-[#EAD0D9] bg-[#FFFCF8] px-5 pb-6 pt-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[3px] text-[#AE6B7F]"><Heart size={13} /> A note from my heart</span>
                  <button type="button" onClick={() => setNoteOpen(false)} aria-label="Close memory note" className="flex h-11 w-11 items-center justify-center rounded-full text-[#A35E76] hover:bg-[#FFF0F3] focus-visible:outline-2 focus-visible:outline-[#A64E6B]"><X size={17} /></button>
                </div>
                <p lang="my" className="text-sm leading-8 text-[#804D5D]">{memory.hiddenMessage}</p>
                <p className="mt-4 text-right font-serif text-sm italic text-[#B16F84]">Always yours, Mg</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => selectMemory(activeIndex - 1)} aria-label="Previous memory" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white bg-white/80 text-[#9D5269] shadow-sm focus-visible:outline-2 focus-visible:outline-[#A64E6B]"><ArrowLeft size={17} /></button>
        <div className="flex gap-2" aria-label="Choose a chapter">
          {memories.map((item, index) => (
            <button key={item.id} type="button" onClick={() => selectMemory(index)} aria-label={`Show ${item.title}`} aria-pressed={index === activeIndex} className={`relative h-14 w-11 overflow-hidden rounded-lg border-2 transition ${index === activeIndex ? "-translate-y-1 border-[#B56C84] shadow-md" : "border-white opacity-60 hover:opacity-100"}`}>
              <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => selectMemory(activeIndex + 1)} aria-label="Next memory" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white bg-white/80 text-[#9D5269] shadow-sm focus-visible:outline-2 focus-visible:outline-[#A64E6B]"><ArrowRight size={17} /></button>
      </div>

      <div className="mt-6 flex flex-col items-center gap-3">
        <button type="button" onClick={(event) => { setNoteOpen(false); setAutoplay((previous) => !previous); if (event.detail > 0) event.currentTarget.blur(); }} aria-pressed={autoplay} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#E7C7D2] bg-white/60 px-5 text-[11px] text-[#95556E] focus-visible:outline-2 focus-visible:outline-[#A64E6B]">
          {autoplay ? <Pause size={13} /> : <Play size={13} />} {autoplay ? "Pause page turns" : "Let the pages turn"}
        </button>
        <div className="h-0.5 w-24 overflow-hidden rounded-full bg-[#EFD9E0]" aria-hidden="true">
          {running && !reducedMotion && <motion.div key={`${activeIndex}-${running}`} initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 7, ease: "linear" }} className="h-full bg-[#B56C84]" />}
        </div>
        <p className="text-center text-[10px] leading-5 text-[#A87687]">{noteOpen ? "Take your time. This memory is staying right here." : !autoplay ? "Pages paused · Press play whenever you’re ready." : hovered || focused ? "Paused while you’re here." : "A new chapter every few moments · Tap a photo to stay."}</p>
      </div>
    </section>
  );
}
