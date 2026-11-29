"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import StudentTable from "@/components/StudentTable";
import EventFeed from "@/components/EventFeed";
import { NOM_NIVEAU } from "@/lib/data/subjects";

export default function ClasseDetailPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = use(params);
  const session = useAcademyStore((s) => s.session);
  const [favorisSeulement, setFavorisSeulement] = useState(false);

  if (!session) return null;
  const classe = session.classes.find((c) => c.id === classId);
  if (!classe) {
    return (
      <div className="p-5 md:p-10">
        <p className="text-slate text-sm">Classe introuvable.</p>
      </div>
    );
  }

  const eleves = classe.matricules.map((m) => session.eleves[m]).filter(Boolean);
  const favoris = eleves.filter((e) => session.favoris?.includes(e.matricule));
  const affiches = favorisSeulement ? favoris : eleves;
  const moys = eleves
    .map((e) => e.moyennes[e.moyennes.length - 1]?.moyenneGenerale)
    .filter((m): m is number => m !== undefined);
  const moyenne = moys.length ? moys.reduce((a, b) => a + b, 0) / moys.length : 0;
  const meilleure = moys.length ? Math.max(...moys) : 0;
  const plusFaible = moys.length ? Math.min(...moys) : 0;
  const tauxReussite = moys.length
    ? Math.round((moys.filter((m) => m >= 10).length / moys.length) * 100)
    : 0;

  return (
    <div className="p-5 md:p-10 max-w-6xl">
      <Link href="/classes" className="text-xs text-slate hover:text-ink mb-4 inline-block">
        ← Toutes les classes
      </Link>
      <PageHeader
        eyebrow={NOM_NIVEAU[classe.niveau]}
        title={classe.nom}
        description={`${eleves.length} élèves. Clique sur l'étoile ☆ d'un élève pour l'ajouter à tes favoris.`}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Moyenne de classe" value={moyenne.toFixed(2)} accent="gold" />
        <StatCard label="Meilleure moyenne" value={meilleure.toFixed(2)} accent="forest" />
        <StatCard label="Plus faible moyenne" value={plusFaible.toFixed(2)} accent="burgundy" />
        <StatCard label="Taux de réussite" value={`${tauxReussite}%`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="font-display text-lg text-ink">Élèves de la classe</h2>
            <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1 text-sm" role="group" aria-label="Filtrer les élèves">
              <button onClick={() => setFavorisSeulement(false)} aria-pressed={!favorisSeulement}
                className={`rounded-lg px-3 py-1.5 ${!favorisSeulement ? "bg-ink text-white" : "text-slate"}`}>
                Tous ({eleves.length})
              </button>
              <button onClick={() => setFavorisSeulement(true)} aria-pressed={favorisSeulement}
                className={`rounded-lg px-3 py-1.5 ${favorisSeulement ? "bg-ink text-white" : "text-slate"}`}>
                ★ Favoris ({favoris.length})
              </button>
            </div>
          </div>
          {affiches.length ? (
            <StudentTable eleves={affiches} />
          ) : (
            <p className="text-sm text-slate card p-5">Aucun favori dans cette classe. Clique sur l&apos;étoile ☆ à gauche d&apos;un élève pour l&apos;ajouter.</p>
          )}
        </div>
        <div>
          <h2 className="font-display text-lg text-ink mb-3">📣 Faits marquants</h2>
          <div className="border border-line bg-white rounded-xl rounded-2xl px-4 py-2">
            <EventFeed eleves={eleves} limite={10} />
          </div>
        </div>
      </div>
    </div>
  );
}
