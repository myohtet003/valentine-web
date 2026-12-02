import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, X } from "lucide-react";

interface ScrapbookItem {
  type: string;
  source: string;
  top: string;
  left: string;
  rotate: number;
  width: number;
  height: number;
}

interface ScrapbookPage {
  id: string;
  title: string;
  date: string;
  items: ScrapbookItem[];
}

const chapterDetails = [
  { title: "A little peace, with you.", label: "Pagoda visits", date: "Days we keep", note: "မနဲ့အတူ သွားခဲ့တဲ့ နေရာလေးတွေက မောင့်အတွက် အေးချမ်းရာလေးတွေပါပဲ။", captions: ["side by side", "a quiet moment", "my safe place", "just us", "stay a little longer"] },
  { title: "The day we celebrated you.", label: "Birthday memories", date: "23 October 2026", note: "မ့ရဲ့ အပြုံးလေးတွေကို နောက်နှစ်တွေလည်း ဒီလိုပဲ မြင်ချင်တယ်။ အမြဲပျော်နေပါနော်။", captions: ["my favourite us", "birthday smiles", "a little kiss", "made with love", "keep this forever"] },
  { title: "Silly days. Sweeter memories.", label: "Thanakhar days", date: "Our little adventures", note: "မနဲ့အတူ ရယ်မောခဲ့ရတဲ့ အခိုက်အတန့်လေးတွေက ပြန်တွေးတိုင်း ပျော်စေတယ်။", captions: ["you make me smile", "a little mischief", "our happy mess", "laugh with me", "sweetest company", "one more smile"] },
  { title: "A coffee, and all my heart.", label: "Coffee together", date: "Slow days with you", note: "ကော်ဖီတစ်ခွက်နဲ့ မ့အနားမှာ ထိုင်နေရရင် မောင့်အတွက် ပြည့်စုံတဲ့ နေ့လေးပါပဲ။", captions: ["my kind of date", "a little sweetness", "coffee & you", "stay for a while", "one more moment"] },
  { title: "Anywhere, as long as it’s us.", label: "Together moments", date: "Forever with you", note: "ဘယ်နေရာရောက်ရောက် မ့လက်ကို တွဲထားရရင် အဲဒီနေရာလေးက မောင့်အိမ်ပါပဲ။", captions: ["my favourite person", "little adventures", "always beside you", "a day to remember", "all my love"] },
];

export function ScrapbookSpread({ pages }: { pages: ScrapbookPage[] }) {
  const [currentPage, setCurrentPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const draggedRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const page = pages[currentPage];
  const details = chapterDetails[currentPage];

  const selectPage = (index: number) => {
    if (index < 0 || index >= pages.length || index === currentPage) return;
    setDirection(index > currentPage ? 1 : -1);
    setCurrentPage(index);
  };

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#FFF0F3] px-5 pb-9 pt-7 text-[#80465D]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,#FFDEE7_0%,transparent_60%),radial-gradient(ellipse_at_bottom_right,#F0DDCE_0%,transparent_50%)]" />
      <header className="text-center">
        <p className="flex items-center justify-center gap-3 text-[9px] font-semibold uppercase tracking-[3px]"><span className="h-px w-7 bg-[#D9ADBF]" /> Our scrapbook <Heart size={12} /></p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={page.id} initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.2 }}>
            <h1 className="mx-auto mt-4 max-w-xs text-[30px] leading-tight text-[#8D4560]" style={{ fontFamily: "'Segoe Print', 'Bradley Hand', cursive" }}>{details.title}</h1>
            <p className="mt-3 text-[9px] uppercase tracking-[3px] text-[#AE7589]">{details.date}</p>
          </motion.div>
        </AnimatePresence>
      </header>

      <div className="relative mt-7" style={{ perspective: 1200 }}>
        <div aria-hidden="true" className="absolute inset-0 translate-x-1 translate-y-2 rotate-1 rounded-[6px] border border-[#E9D4CF] bg-[#F5EAE0] shadow-md" />
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.section
            key={page.id}
            aria-label={details.label}
            custom={direction}
            variants={{ enter: (value: number) => ({ opacity: 0, rotateY: reducedMotion ? 0 : value * 12, x: reducedMotion ? 0 : value * 12 }), center: { opacity: 1, rotateY: 0, x: 0 }, exit: (value: number) => ({ opacity: 0, rotateY: reducedMotion ? 0 : value * -12, x: reducedMotion ? 0 : value * -12 }) }}
            initial="enter" animate="center" exit="exit"
            transition={{ duration: reducedMotion ? 0 : 0.35 }}
            drag={reducedMotion ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }} dragElastic={0.08}
            onPointerDownCapture={() => { draggedRef.current = false; }}
            onDragStart={() => { draggedRef.current = true; }}
            onDragEnd={(_, { offset }) => { if (offset.x < -45) selectPage(currentPage + 1); else if (offset.x > 45) selectPage(currentPage - 1); }}
            className="relative rounded-[6px] border border-[#EADBD5] bg-[#FFFCF6] p-3 pb-5 shadow-[0_16px_40px_-20px_#8F5B6D66]"
            style={{ touchAction: "pan-y", backgroundImage: "radial-gradient(#D8B5AF55 0.6px, transparent 0.6px)", backgroundSize: "18px 18px" }}
          >
            <div className="flex items-center justify-between border-b border-[#EADBD5]/70 pb-3 text-[8px] font-semibold uppercase tracking-[2px] text-[#B17E8C]">
              <span>{details.label}</span><span>vol. 0{currentPage + 1}</span>
            </div>
            <div className="relative mt-3 aspect-[350/505]">
              {page.items.map((item, index) => (
                <motion.button
                  key={`${page.id}-${index}`} type="button"
                  aria-label={`Open ${details.label}: ${details.captions[index]}`}
                  onClick={(event) => { if (!draggedRef.current || event.detail === 0) setSelectedIndex(index); }}
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 22, rotate: reducedMotion ? item.rotate : item.rotate - 7, scale: reducedMotion ? 1 : 0.9 }}
                  animate={{ opacity: 1, y: 0, rotate: item.rotate, scale: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.55, delay: reducedMotion ? 0 : 0.12 + index * 0.12 }}
                  whileHover={reducedMotion ? undefined : { y: -5, scale: 1.03, zIndex: 30 }}
                  whileFocus={reducedMotion ? undefined : { y: -3, zIndex: 30 }}
                  className="absolute rounded-[2px] border border-[#EADDD6] bg-white p-[2%] pb-[5%] shadow-[0_5px_12px_-3px_#6E45523D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A64E6B]"
                  style={{ top: item.top, left: `${Math.min(Number.parseFloat(item.left), 96 - item.width / 3.5)}%`, width: `${item.width / 3.5}%`, height: `${item.height / 5.05}%`, zIndex: item.type === "sticker" ? 20 : 10 }}
                >
                  {(index === 0 || index === 3) && <span aria-hidden="true" className="absolute -top-[7%] left-1/2 z-10 h-[12%] w-[40%] -translate-x-1/2 -rotate-6 bg-[#E7B9C4]/75 shadow-sm" />}
                  <img src={item.source} alt={details.captions[index]} draggable={false} className="h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-[2%] truncate px-1 text-center font-serif text-[clamp(6px,1.8vw,9px)] italic text-[#9D6478]">{details.captions[index]}</span>
                </motion.button>
              ))}
              <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 -rotate-12 text-[#C68B9D]"><Heart size={24} strokeWidth={1} /></span>
            </div>
            <div className="flex items-end justify-between border-t border-[#EADBD5]/70 pt-4">
              <p className="font-serif text-sm italic text-[#A76D82]">With love, Mg ♡</p>
              <span className="text-[8px] uppercase tracking-[1px] text-[#B9929F]">Tap a photo to linger</span>
            </div>
          </motion.section>
        </AnimatePresence>
        <PressedFlower />
      </div>

      <div className="mt-7 flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous scrapbook page" onClick={() => selectPage(currentPage - 1)} disabled={currentPage === 0} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white bg-white/70 text-[#9E5E77] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#A64E6B]"><ArrowLeft size={17} /></button>
        <div className="flex gap-0.5" aria-label="Choose a scrapbook page">
          {pages.map((item, index) => <button type="button" key={item.id} onClick={() => selectPage(index)} aria-label={`Show ${chapterDetails[index].label}`} aria-pressed={currentPage === index} className="flex h-11 w-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#A64E6B]"><span className={`h-1.5 rounded-full transition-all ${currentPage === index ? "w-6 bg-[#AA657E]" : "w-1.5 bg-[#DDBDC9]"}`} /></button>)}
        </div>
        <button type="button" aria-label="Next scrapbook page" onClick={() => selectPage(currentPage + 1)} disabled={currentPage === pages.length - 1} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white bg-white/70 text-[#9E5E77] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#A64E6B]"><ArrowRight size={17} /></button>
      </div>
      <p aria-live="polite" className="mt-3 text-center text-[9px] uppercase tracking-[2px] text-[#AD7F90]">Page {currentPage + 1} of {pages.length} · Made of moments, made of us</p>

      {selectedIndex !== null && <PhotoViewer source={page.items[selectedIndex].source} caption={details.captions[selectedIndex]} note={details.note} onClose={() => setSelectedIndex(null)} />}
    </div>
  );
}

function PressedFlower() {
  return (
    <svg aria-hidden="true" viewBox="0 0 70 110" className="pointer-events-none absolute -bottom-4 -right-3 z-30 w-16 rotate-12 opacity-80">
      <path d="M37 103 Q29 62 37 29 M34 75 Q13 73 15 54 Q31 55 34 75 M35 58 Q57 56 57 40 Q40 41 35 58" fill="#A7AF8C" stroke="#879575" strokeWidth="1.5" />
      {[0, 60, 120, 180, 240, 300].map((angle) => <ellipse key={angle} cx="37" cy="16" rx="7" ry="13" transform={`rotate(${angle} 37 29)`} fill="#D99AAA" stroke="#C5879B" strokeWidth="0.7" />)}
      <circle cx="37" cy="29" r="6" fill="#D9BF88" />
    </svg>
  );
}

function PhotoViewer({ source, caption, note, onClose }: { source: string; caption: string; note: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby="scrapbook-photo-caption" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto border-0 bg-[#3E2835]/95 p-5 text-[#80465D] backdrop:bg-[#3E2835]/80">
      <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center py-12">
        <button autoFocus type="button" onClick={onClose} aria-label="Close photo viewer" className="fixed right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white focus-visible:outline-2 focus-visible:outline-white"><X size={22} /></button>
        <motion.figure initial={{ opacity: 0, y: reducedMotion ? 0 : 15, rotate: reducedMotion ? 0 : -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: reducedMotion ? 0 : 0.3 }} className="rounded-sm bg-[#FFFCF6] p-3 pb-6 shadow-2xl">
          <img src={source} alt={caption} className="max-h-[60dvh] w-full object-contain" />
          <figcaption id="scrapbook-photo-caption" className="mt-5 text-center font-serif text-xl italic">{caption}</figcaption>
          <p lang="my" className="mt-3 px-3 text-center text-sm leading-8 text-[#9A6A7D]">{note}</p>
          <p className="mt-5 text-center font-serif text-xs italic text-[#B88698]">A moment I’ll always keep. ♡</p>
        </motion.figure>
      </div>
    </dialog>
  );
}
