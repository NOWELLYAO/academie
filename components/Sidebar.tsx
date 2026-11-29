"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useAcademyStore } from "@/lib/store/useAcademyStore";
import { RUBRIQUES, SECTIONS, rubriqueActive } from "@/lib/navigation";

const ETAPES: Record<string, string> = {
  T1: "Trimestre 1", T2: "Trimestre 2", T3: "Trimestre 3",
  examen: "Examens", orientation: "Orientation", annee_suivante: "Rentrée",
};

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const s = useAcademyStore((x) => x.session);
  const active = rubriqueActive(path);
  const actions = s?.jeu?.actionPoints ?? 0;

  return (
    <>
      <Link href="/" onClick={onNavigate} className="block px-5 py-5 border-b border-white/10">
        <span className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[var(--gold-2)] text-[var(--ink)] flex items-center justify-center font-display text-xl">A</span>
          <span>
            <span className="block font-display text-lg text-white leading-tight">Académie</span>
            <span className="block text-xs text-white/50">{s?.nomSession ?? "Aucune partie"}</span>
          </span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin" aria-label="Navigation principale">
        {SECTIONS.map((sec) => (
          <div key={sec.id} className="mb-5">
            <p className="px-3 mb-1.5 text-xs text-white/40">{sec.label}</p>
            <ul className="space-y-0.5">
              {RUBRIQUES.filter((r) => r.section === sec.id).map((r) => {
                const isActive = active?.id === r.id;
                return (
                  <li key={r.id}>
                    <Link href={r.href} onClick={onNavigate} aria-current={isActive ? "page" : undefined}
                      className={clsx(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                        isActive ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"
                      )}>
                      <span aria-hidden className="w-5 text-center">{r.icon}</span>
                      <span className="flex-1">{r.label}</span>
                      {r.id === "jeu" && s && actions > 0 && (
                        <span className="text-xs rounded-full bg-[var(--gold-2)] text-[var(--ink)] px-2 font-semibold" title="Actions restantes">{actions}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-white/10 text-xs text-white/55 space-y-1">
        {s ? (
          <>
            <p className="text-white/80">{s.anneeCourante.libelle}, {ETAPES[s.anneeCourante.etapeCourante] ?? s.anneeCourante.etapeCourante}</p>
            <Link href="/exports" onClick={onNavigate} className="hover:text-white">Exporter les données</Link>
          </>
        ) : (
          <Link href="/" onClick={onNavigate} className="hover:text-white">Créer une partie</Link>
        )}
      </div>
    </>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  if (path === "/") return null;

  return (
    <>
      <header className="md:hidden sticky top-0 z-30 safe-top bg-[var(--ink)] text-white">
        <div className="h-14 px-4 flex items-center justify-between">
          <Link href="/jeu" className="font-display text-lg">Académie</Link>
          <button onClick={() => setOpen(true)} className="w-10 h-10 rounded-xl bg-white/10" aria-label="Ouvrir le menu">☰</button>
        </div>
      </header>
      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[85%] max-w-xs bg-[var(--ink)] text-white flex flex-col safe-top safe-bottom shadow-2xl">
            <div className="flex justify-end p-3">
              <button onClick={() => setOpen(false)} className="w-9 h-9 rounded-lg bg-white/10" aria-label="Fermer le menu">×</button>
            </div>
            <Nav onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <aside className="hidden md:flex md:w-[248px] md:shrink-0 bg-[var(--ink)] text-white md:flex-col sticky top-0 h-screen">
        <Nav />
      </aside>
    </>
  );
}
