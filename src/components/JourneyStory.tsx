"use client";
import { useEffect, useRef, useState } from "react";
import { JourneyArt, chapterAt, type SvgKit } from "./journeyArt";
import { cx } from "./ui";

const WEB: SvgKit = { Svg: "svg", G: "g", Path: "path", Circle: "circle", Rect: "rect", Ellipse: "ellipse", Line: "line", Text: "text" };

const CHAPTERS = [
  { n: "1", title: "Job chahiye…", text: "T-shirt, jeans and a phone full of “no vacancy”. Make a free profile and a resume link on CareerChinta in minutes." },
  { n: "2", title: "Interview day", text: "3-piece suit, full confidence. Companies find you, book an interview slot, and you get every update in one place." },
  { n: "3", title: "Job mil gayi! 🎉", text: "Offer letter in hand, joining tracked. Career ki chinta khatam." },
];

/**
 * Scroll story ("scrollytelling"): the section is several screens tall and the
 * picture stays pinned while you scroll, so scrolling plays the animation
 * forward and backward like the frames of a film.
 */
export function JourneyStory() {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const ch = chapterAt(p);

  return (
    <section ref={ref} className="relative mt-10 h-[420vh]" aria-label="How CareerChinta gets you hired">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center gap-4 py-4">
        <p className="text-xs font-bold uppercase tracking-widest text-orange-600">Scroll to see your journey ↓</p>
        <div className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-200">
          <div className="aspect-[6/5] w-full sm:aspect-[6/4]">
            <JourneyArt K={WEB} p={p} height="100%" />
          </div>
          {/* progress bar */}
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-200/70">
            <div className="h-full bg-gradient-to-r from-orange-500 to-amber-400" style={{ width: `${p * 100}%` }} />
          </div>
        </div>
        <div className="grid w-full max-w-3xl gap-2 sm:grid-cols-3">
          {CHAPTERS.map((c, i) => (
            <div key={c.n}
              className={cx("rounded-2xl p-3 ring-1 transition duration-300",
                i === ch ? "bg-slate-950 text-white ring-slate-950 shadow-lg" : "hidden bg-white text-slate-500 ring-slate-200 sm:block")}>
              <p className="flex items-center gap-2 text-sm font-extrabold">
                <span className={cx("grid h-6 w-6 place-items-center rounded-full text-xs", i === ch ? "bg-orange-500 text-white" : "bg-slate-100")}>{c.n}</span>
                {c.title}
              </p>
              <p className={cx("mt-1 text-xs leading-relaxed", i === ch ? "text-slate-300" : "")}>{c.text}</p>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className={cx("rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-orange-600", p > 0.85 ? "opacity-100" : "pointer-events-none opacity-0")}>
          Start your journey, free →
        </button>
      </div>
    </section>
  );
}
