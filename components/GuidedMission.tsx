"use client";
import Link from "next/link";

type Props = {
  chapter: number;
  chapterTitle: string;
  objective?: { titre?: string; title?: string; description?: string; progression?: number; cible?: number } | null;
  step: string;
  actionLabel: string;
  actionHref: string;
  tip: string;
};

export default function GuidedMission({chapter, chapterTitle, objective, step, actionLabel, actionHref, tip}: Props){
  const title = objective?.titre ?? objective?.title ?? "Découvrir ta première destinée";
  const progress = objective?.cible ? Math.min(100, Math.round(((objective.progression ?? 0) / objective.cible) * 100)) : 0;
  return <section className="guided-mission rounded-[30px] overflow-hidden text-white shadow-2xl">
    <div className="p-6 md:p-8 relative">
      <div className="absolute -right-20 -top-28 w-80 h-80 rounded-full bg-violet-500/20 blur-3xl"/>
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[.18em] font-bold text-amber-300">
          <span className="guided-step">CHAPITRE {chapter}</span><span className="text-white/30">•</span><span>{chapterTitle}</span>
        </div>
        <div className="mt-5 grid lg:grid-cols-[1fr_auto] gap-7 items-end">
          <div>
            <div className="text-xs text-white/50 uppercase tracking-[.16em]">🎯 Ta mission maintenant</div>
            <h2 className="font-display text-3xl md:text-4xl mt-2">{title}</h2>
            <p className="text-white/65 text-sm md:text-base mt-2 max-w-2xl">{objective?.description ?? "Commence par observer. Le jeu te guidera ensuite vers la prochaine décision."}</p>
            {objective && <div className="mt-5 max-w-xl"><div className="flex justify-between text-[10px] text-white/50"><span>{Math.min(objective.progression ?? 0, objective.cible ?? 0)} / {objective.cible ?? 0}</span><b>{progress}%</b></div><div className="h-2 rounded-full bg-white/10 mt-2 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-violet-400" style={{width:`${progress}%`}}/></div></div>}
          </div>
          <div className="w-full lg:w-[270px]">
            <div className="rounded-2xl bg-white/7 border border-white/10 p-4 mb-3">
              <div className="text-[10px] text-cyan-300 uppercase tracking-[.16em] font-bold">👉 Prochaine action</div>
              <div className="font-semibold mt-2">{step}</div>
            </div>
            <Link href={actionHref} className="block text-center rounded-2xl bg-gradient-to-r from-amber-300 to-violet-400 text-[#0b1020] px-5 py-4 font-bold shadow-lg hover:scale-[1.01] transition-transform">{actionLabel} →</Link>
          </div>
        </div>
      </div>
    </div>
    <div className="px-6 md:px-8 py-4 bg-white/5 border-t border-white/10 flex gap-3 items-start">
      <span className="text-xl">🧑‍🏫</span><div><div className="text-[10px] uppercase tracking-[.16em] text-white/35 font-bold">Conseil du guide</div><p className="text-xs text-white/60 mt-1">{tip}</p></div>
    </div>
  </section>
}
