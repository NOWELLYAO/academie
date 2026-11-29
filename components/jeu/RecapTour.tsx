"use client";
import { useEffect, useRef } from "react";
import type { RecapTour as Recap } from "@/lib/store/useAcademyStore";

const NOMS: Record<string, string> = {
  T1: "Trimestre 1", T2: "Trimestre 2", T3: "Trimestre 3",
  examen: "Examens", orientation: "Orientation", annee_suivante: "Rentrée",
};

const n1 = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fcfa = (n: number) => `${(n / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M FCFA`;

export default function RecapTour({ recap, onClose }: { recap: Recap; onClose: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const dBudget = recap.budgetApres - recap.budgetAvant;
  const dRep = recap.reputationApres - recap.reputationAvant;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="recap-titre">
      <div className="absolute inset-0 bg-ink/60" onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl recap-in">
        <div className="turn-bar rounded-none sm:rounded-t-3xl">
          <p className="text-sm text-white/60">{recap.anneeAvant}</p>
          <h2 id="recap-titre" className="font-display text-3xl mt-1">Fin : {NOMS[recap.etapeAvant] ?? recap.etapeAvant}</h2>
          <p className="text-sm text-white/70 mt-1">
            Prochaine étape : {NOMS[recap.etapeApres] ?? recap.etapeApres}
            {recap.anneeApres !== recap.anneeAvant ? `, année ${recap.anneeApres}` : ""}
          </p>
        </div>

        <div className="p-5 md:p-6 space-y-5">
          {recap.objectifs.length > 0 && (
            <div className="rounded-2xl bg-forest-soft p-4">
              <p className="font-semibold text-forest">Objectifs atteints</p>
              <ul className="text-sm mt-1">{recap.objectifs.map((o) => <li key={o}>✓ {o}</li>)}</ul>
              {recap.chapitreApres > recap.chapitreAvant && (
                <p className="text-sm mt-2 font-semibold">Chapitre {recap.chapitreApres} débloqué.</p>
              )}
            </div>
          )}

          {recap.eleves.length > 0 ? (
            <div>
              <p className="font-semibold">Tes élèves</p>
              <table className="w-full text-sm mt-2">
                <thead>
                  <tr className="text-left text-xs text-slate">
                    <th className="font-normal py-1">Élève</th>
                    <th className="font-normal py-1 hidden sm:table-cell">Pourquoi</th>
                    <th className="font-normal py-1 text-right">Moyenne</th>
                  </tr>
                </thead>
                <tbody>
                  {recap.eleves.map((e) => {
                    const delta = e.apres - e.avant;
                    const nouveau = e.avant === 0;
                    return (
                      <tr key={e.matricule} className="border-t border-line">
                        <td className="py-2">{e.nom}</td>
                        <td className="py-2 text-slate hidden sm:table-cell">{e.raison}</td>
                        <td className="py-2 text-right tabular-nums">
                          {nouveau ? "" : `${n1(e.avant)} → `}<b>{n1(e.apres)}</b>
                          {!nouveau && Math.abs(delta) >= 0.05 && (
                            <span className={`ml-2 text-xs ${delta > 0 ? "text-forest" : "text-redpen"}`}>
                              {delta > 0 ? "+" : ""}{n1(delta)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate">Tu n&apos;as ciblé personne pendant ce tour. Au prochain, choisis un élève et agis : c&apos;est là que les trajectoires changent.</p>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-line p-3">
              <p className="text-xs text-slate">Budget</p>
              <p className="font-semibold tabular-nums">{fcfa(recap.budgetApres)}{dBudget !== 0 && <span className={`ml-2 text-xs ${dBudget > 0 ? "text-forest" : "text-redpen"}`}>{dBudget > 0 ? "+" : ""}{fcfa(dBudget)}</span>}</p>
            </div>
            <div className="rounded-xl border border-line p-3">
              <p className="text-xs text-slate">Réputation</p>
              <p className="font-semibold tabular-nums">{recap.reputationApres}/100{dRep !== 0 && <span className={`ml-2 text-xs ${dRep > 0 ? "text-forest" : "text-redpen"}`}>{dRep > 0 ? "+" : ""}{dRep}</span>}</p>
            </div>
          </div>

          {recap.monde && <p className="text-sm"><b>Le monde : </b>{recap.monde}</p>}
          {recap.evenement && <p className="text-sm"><b>Nouvel événement : </b>{recap.evenement.replace(/^\S+\s/, "")}. Une décision t&apos;attend.</p>}
          {recap.resume && <p className="text-xs text-slate whitespace-pre-line">{recap.resume}</p>}

          <button ref={ref} onClick={onClose} className="btn-primary w-full justify-center">Jouer l&apos;étape suivante</button>
        </div>
      </div>
    </div>
  );
}
