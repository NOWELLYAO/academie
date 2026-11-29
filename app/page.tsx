"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";

type Mode = "libre" | "histoire" | "ironman";
const MODES: { id: Mode; titre: string; texte: string }[] = [
  { id: "histoire", titre: "Histoire", texte: "Douze chapitres d'objectifs à accomplir, du premier talent à la légende." },
  { id: "libre", titre: "Libre", texte: "Les mêmes règles, sans pression : joue à ton rythme." },
  { id: "ironman", titre: "Ironman", texte: "Deux actions par tour au lieu de trois, et pas de retour en arrière." },
];

const BOUCLE = [
  { titre: "Choisis un élève", texte: "Les meilleurs, ceux qui décrochent, ou ces profils discrets que personne ne remarque." },
  { titre: "Agis", texte: "Observe-le pour révéler son potentiel, coache-le, lance-lui un défi… Trois actions par tour." },
  { titre: "Termine le tour", texte: "Le trimestre se joue. Ses notes montent, ou pas. Tu découvres ce que tes choix ont changé." },
];

export default function Home() {
  const router = useRouter();
  const session = useAcademyStore((s) => s.session);
  const start = useAcademyStore((s) => s.nouvelleSession);
  const [nom, setNom] = useState("Génération 2026");
  const [mode, setMode] = useState<Mode>("histoire");
  const [busy, setBusy] = useState(false);
  const [confirmer, setConfirmer] = useState(false);

  function lancer() {
    if (session && !confirmer) { setConfirmer(true); return; }
    setBusy(true);
    setTimeout(() => { start(nom.trim() || "Génération 2026", mode); router.push("/jeu"); }, 50);
  }

  return (
    <main className="min-h-screen">
      <div className="max-w-6xl mx-auto px-5 md:px-10 py-8 md:py-12">
        <header className="flex items-center justify-between">
          <span className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--ink)] text-[var(--gold-2)] flex items-center justify-center font-display text-xl">A</span>
            <span className="font-display text-xl">Académie</span>
          </span>
          {session && <Link href="/jeu" className="btn-primary">Reprendre {session.nomSession}</Link>}
        </header>

        <section className="grid lg:grid-cols-[1.15fr_.85fr] gap-10 lg:gap-16 items-start mt-12 md:mt-20">
          <div>
            <h1 className="font-display text-5xl md:text-7xl leading-[0.95] tracking-tight max-w-[12ch]">
              600 élèves entrent en 3e. Que vont-ils devenir&nbsp;?
            </h1>
            <p className="text-lg text-slate mt-6 max-w-[52ch] leading-relaxed">
              Tu diriges l&apos;Académie. Chaque trimestre, tu as quelques actions pour changer la trajectoire
              d&apos;un élève — puis tu suis ta promotion du BEPC jusqu&apos;à la vie active.
            </p>
            <ol className="mt-10 space-y-5 max-w-xl">
              {BOUCLE.map((b, i) => (
                <li key={b.titre} className="flex gap-4">
                  <span className="font-display text-2xl text-[var(--gold)] w-6 shrink-0 tabular-nums">{i + 1}</span>
                  <span>
                    <span className="font-semibold block">{b.titre}</span>
                    <span className="text-sm text-slate">{b.texte}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="student-card p-6 md:p-7">
            <h2 className="font-display text-2xl">Nouvelle partie</h2>
            <label htmlFor="nom" className="block text-sm text-slate mt-5">Nom de ta promotion</label>
            <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} className="input w-full mt-1.5" />
            <fieldset className="mt-5">
              <legend className="text-sm text-slate">Mode de jeu</legend>
              <div className="space-y-2 mt-1.5">
                {MODES.map((m) => (
                  <label key={m.id} className={`flex gap-3 rounded-xl border p-3 cursor-pointer ${mode === m.id ? "border-[var(--ink)] bg-white" : "border-line bg-white/60"}`}>
                    <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} className="mt-1 accent-[var(--ink)]" />
                    <span>
                      <span className="font-semibold text-sm block">{m.titre}</span>
                      <span className="text-xs text-slate">{m.texte}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {confirmer && (
              <p className="text-sm text-redpen mt-4">
                {session?.modeJeu === "ironman"
                  ? "Ta partie Ironman en cours sera remplacée. Clique à nouveau pour confirmer."
                  : "Ta partie en cours sera remplacée. Clique à nouveau pour confirmer."}
              </p>
            )}
            <button onClick={lancer} disabled={busy} className="bell w-full mt-5">
              {busy ? "Création des 600 élèves…" : confirmer ? "Remplacer et commencer" : "Commencer la partie"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
