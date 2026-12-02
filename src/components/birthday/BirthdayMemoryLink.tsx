import { ArrowUpRight, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import birthdayPhoto from "../../assets/images/birthday/1.jpg";

export function BirthdayMemoryLink() {
  return (
    <Link
      to="/birthday-memories"
      className="group relative isolate block overflow-hidden rounded-[28px] border border-white bg-[#FFF9FB] p-5 text-[#800F2F] shadow-[0_12px_40px_-20px_#C9184A55] transition hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9184A] motion-reduce:transform-none"
    >
      <div aria-hidden="true" className="absolute -right-8 -top-10 -z-10 h-48 w-48 rounded-full bg-[#FFCCD5]/45 blur-2xl" />
      <div className="flex items-center gap-5">
        <div className="relative w-24 shrink-0 -rotate-6 bg-white p-1.5 pb-5 shadow-md transition-transform group-hover:rotate-0 motion-reduce:transition-none">
          <img src={birthdayPhoto} alt="A keepsake from her birthday" className="aspect-[4/5] w-full object-cover" loading="lazy" />
          <Heart aria-hidden="true" size={10} className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[#C9184A]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-semibold uppercase tracking-[2px] text-[#C9184A]">23 October 2026 · A keepsake</p>
          <h2 className="mt-2 font-serif text-2xl leading-tight">Birthday memories</h2>
          <p lang="my" className="mt-2 text-xs leading-6 text-[#800F2F]/75">မ့အတွက် သိမ်းထားတဲ့ အမှတ်တရလေးတွေ။</p>
          <span className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#A4133C]">Open our album <ArrowUpRight size={15} aria-hidden="true" /></span>
        </div>
      </div>
    </Link>
  );
}
