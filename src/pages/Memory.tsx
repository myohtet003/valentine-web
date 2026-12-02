import { motion, useReducedMotion } from "framer-motion";
import { Heart, Sparkles } from "lucide-react";
import { MemoryAlbum } from "../components/memories/MemoryAlbum";
import meetImg from "../assets/images/meet.jpg";
import movieImg from "../assets/images/movie.jpg";
import travelImg from "../assets/images/travel.jpg";

const memories = [
  {
    id: "1",
    title: "The Days We Met With VC",
    image: meetImg,
    hiddenMessage:
      "အစောပိုင်းလတွေတုန်းက VC ပြောရင် မက စကားပြောရင်တို့  မျက်လုံးချင်းဆုံရင် ရှက်နေခဲ့တာလေးတွေကို သတိရမိသေးတယ်။ မက VC ပြောတိုင်း အမြဲတမ်း effect လေးသုံးပီး ပြောတတ်တာလေးက မောင့်အတွက်တော့ အရမ်းချစ်ဖို့ကောင်းခဲ့တာ။ အဲဒီ Video Call လေးတွေကနေစပြီး မောင့်ဘဝထဲ မ ရောက်လာခဲ့တာပါပဲ။ ❤️",
  },
  {
    id: "2",
    title: "First Movie Date",
    image: movieImg,
    hiddenMessage:
      "ဒါဟာ ဘဝမှာ ပထမဆုံးအကြိမ် မိန်းကလေးတစ်ယောက်နဲ့ အတူတူကြည့်ခဲ့ဖူးတဲ့ ရုပ်ရှင်လေးပေါ့။ အဲ့ဒီလူက မ ဖြစ်နေတာတင်မကဘဲ မောင့်အပေါ်  အရမ်းဂရုစိုက်ပြီး နွေးနွေးထွေးထွေး ရှိပေးတဲ့ကောင်မလေး တစ်ယောက်ပါ ခုချိန်ထိ ဖြစ်နေခဲ့တာ။ ❤️ (ပုံကတော့ အရမ်းလှနေကြတယ်😂)",
  },
  {
    id: "3",
    title: "First Travel Together",
    image: travelImg,
    hiddenMessage:
      "ဒါဟာ မ နဲ့အတူ ပထမဆုံးအကြိမ် ကားတူတူစီးခဲ့ဖူးတဲ့ အမှတ်တရလေးပေါ့။ အနားမှာ 'မ' ရှိနေပေးတော့ စိတ်ထဲမှာ အရမ်းလုံခြုံပြီး နွေးထွေးသလို ခံစားရတယ်။😅 ဒီ ကမ္ဘာကြီးထဲမှာ မောင့်ရဲ့ စိတ်အေးချမ်းရာလေး ဖြစ်ပေးလို့ ကျေးဇူးတင်ပါတယ်နော်။ နောင်လည်း ခုလိုပဲ မ့ လက်ကိုတွဲပြီး ကားတူတူစီးပီး ခရီးတွေသွားချင်သေးတယ်... အမြဲတမ်းပေါ့။ ❤️",
  },
];

export default function RomanticScrapbook() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#FFF0F3] px-5 pb-10 pt-9 text-[#793F54]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,#FFDFE8_0%,transparent_55%),radial-gradient(ellipse_at_bottom_right,#F0DDCE_0%,transparent_50%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-25" style={{ backgroundImage: "radial-gradient(#BD8B9A 0.6px, transparent 0.6px)", backgroundSize: "22px 22px" }} />
      <header className="relative mb-8 text-center">
        <div className="mb-4 inline-flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[4px] text-[#A96D82]">
          <span className="h-px w-7 bg-[#D8B2C0]" /><Heart size={12} /> Our love story <span className="h-px w-7 bg-[#D8B2C0]" />
        </div>
        <h1 className="font-serif text-[38px] leading-tight">Some days deserve<br /><span className="italic text-[#B36983]">to be kept.</span></h1>
        <p lang="my" className="mx-auto mt-4 max-w-[280px] text-xs leading-7 text-[#A07182]">မနဲ့အတူရှိခဲ့တဲ့ အချိန်လေးတွေ၊ ပြန်ကြည့်တိုင်း ပြုံးမိတဲ့ အမှတ်တရတွေ။</p>
        <motion.span aria-hidden="true" className="absolute right-1 top-9 text-[#C68BA1]" animate={reducedMotion ? undefined : { rotate: [0, 15, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 4, repeat: Infinity }}><Sparkles size={22} strokeWidth={1} /></motion.span>
      </header>

      <MemoryAlbum memories={memories} />

      <p className="mt-8 text-center font-serif text-sm italic text-[#B17D91]">Every chapter leads me back to you.</p>
    </div>
  );
}
