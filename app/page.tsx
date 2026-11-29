"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";

const REGLES = [
  { titre: "Une année après l'autre", texte: "Trois trimestres, les examens, puis le passage en classe supérieure. Personne ne redouble." },
  { titre: "Sous 10, c'est fini", texte: "Une moyenne de l'année sous 10, ou un BEPC ou un Bac raté, et l'élève est renvoyé pour toujours. Après le Bac, la moyenne sous 10 suffit." },
  { titre: "Jusqu'au premier emploi", texte: "Prépa, DUT, université, école d'ingénieurs : on suit chaque élève jusqu'à ce qu'il travaille." },
];

export default function Home() {
  const router = useRouter();
  const session = useAcademyStore((s) => s.session);
  const start = useAcademyStore((s) => s.nouvelleSession);
  const [nom, setNom] = useState("Génération 2026");
  const [busy, setBusy] = useState(false);
  const [confirmer, setConfirmer] = useState(false);

  function lancer() {
    if (session && !confirmer) { setConfirmer(true); return; }
    setBusy(true);
    setTimeout(() => { start(nom.trim() || "Génération 2026"); router.push("/dashboard"); }, 50);
  }

  return (
    <main className="min-h-screen">
      <div className="max-w-6xl mx-auto px-5 md:px-10 py-8 md:py-12">
        <header className="flex items-center justify-between">
          <span className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--ink)] text-[var(--gold-2)] flex items-center justify-center font-display text-xl">A</span>
            <span className="font-display text-xl">Académie</span>
          </span>
          {session && <Link href="/dashboard" className="btn-primary">Reprendre {session.nomSession}</Link>}
        </header>

        <section className="grid lg:grid-cols-[1.15fr_.85fr] gap-10 lg:gap-16 items-start mt-12 md:mt-20">
          <div>
            <h1 className="font-display text-5xl md:text-7xl leading-[0.95] tracking-tight max-w-[12ch]">
              600 élèves entrent en 3e. Combien iront au bout&nbsp;?
            </h1>
            <p className="text-lg text-slate mt-6 max-w-[52ch] leading-relaxed">
              Suis une promotion année après année, du BEPC jusqu&apos;au premier emploi.
            </p>
            <ul className="mt-10 space-y-5 max-w-xl">
              {REGLES.map((r) => (
                <li key={r.titre}>
                  <span className="font-semibold block">{r.titre}</span>
                  <span className="text-sm text-slate">{r.texte}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="student-card p-6 md:p-7">
            <h2 className="font-display text-2xl">Nouvelle promotion</h2>
            <label htmlFor="nom" className="block text-sm text-slate mt-5">Nom de la promotion</label>
            <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} className="input w-full mt-1.5" />
            {confirmer && (
              <p className="text-sm text-redpen mt-4">La promotion en cours sera remplacée. Clique à nouveau pour confirmer.</p>
            )}
            <button onClick={lancer} disabled={busy} className="bell w-full mt-5">
              {busy ? "Création des 600 élèves…" : confirmer ? "Remplacer et commencer" : "Commencer l'année scolaire"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
