"use client";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";
import type { Eleve } from "@/lib/models/types";
import { NOM_NIVEAU } from "@/lib/data/subjects";
import { SEUIL_RENVOI } from "@/lib/engines/orientation";
import { nomClasseEleve } from "@/lib/utils/classe";

const ETAPES = [
  { id: "T1", nom: "Trimestre 1", bouton: "Simuler le trimestre 1" },
  { id: "T2", nom: "Trimestre 2", bouton: "Simuler le trimestre 2" },
  { id: "T3", nom: "Trimestre 3", bouton: "Simuler le trimestre 3" },
  { id: "examen", nom: "BEPC & Bac", bouton: "Passer le BEPC et le Bac" },
  { id: "orientation", nom: "Fin d'année", bouton: "Décider des passages et des renvois" },
  { id: "annee_suivante", nom: "Rentrée", bouton: "Commencer l'année suivante" },
];

const SCOLARISE = ["actif", "redoublant", "universite"];
const n1 = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;
const nomNiveau = (n: string) => (NOM_NIVEAU as Record<string, string>)[n] ?? n;

/** Moyenne de l'année en cours (pondérée T1 = 1, T2 = T3 = 2), ou null si aucun trimestre. */
function moyenneEnCours(e: Eleve, annee: string): number | null {
  const poids: Record<number, number> = { 1: 1, 2: 2, 3: 2 };
  const ms = e.moyennes.filter((m) => m.annee === annee);
  if (!ms.length) return null;
  const annuelle = ms.find((m) => m.moyenneAnnuelle !== undefined)?.moyenneAnnuelle;
  if (annuelle !== undefined) return annuelle;
  const tot = ms.reduce((t, m) => t + m.moyenneGenerale * (poids[m.trimestre] ?? 1), 0);
  return tot / ms.reduce((t, m) => t + (poids[m.trimestre] ?? 1), 0);
}

export default function Dashboard() {
  const s = useAcademyStore((x) => x.session);
  const avancer = useAcademyStore((x) => x.avancerEtape);
  const bilan = useAcademyStore((x) => x.dernierBilan);

  if (!s) {
    return (
      <div className="page">
        <div className="card p-8 max-w-xl">
          <h1 className="font-display text-3xl">Aucune promotion en cours</h1>
          <p className="text-slate mt-2">Crée une promotion de 600 élèves pour commencer l&apos;année scolaire.</p>
          <Link href="/" className="btn-primary mt-5">Créer une promotion</Link>
        </div>
      </div>
    );
  }

  const eleves = Object.values(s.eleves);
  const scolarises = eleves.filter((e) => SCOLARISE.includes(e.statut));
  const renvoyes = eleves.filter((e) => e.statut === "recale");
  const auTravail = eleves.filter((e) => e.carriere);
  const terminee = scolarises.length === 0;
  const annee = s.anneeCourante.libelle;
  const etapeIndex = ETAPES.findIndex((e) => e.id === s.anneeCourante.etapeCourante);
  const etape = ETAPES[etapeIndex] ?? ETAPES[0];

  const parNiveau = new Map<string, number>();
  scolarises.forEach((e) => parNiveau.set(e.niveau, (parNiveau.get(e.niveau) ?? 0) + 1));

  const enDanger = scolarises
    .map((e) => ({ e, m: moyenneEnCours(e, annee) }))
    .filter((x): x is { e: Eleve; m: number } => x.m !== null && x.m < SEUIL_RENVOI)
    .sort((a, b) => a.m - b.m);

  const meilleursSalaires = [...auTravail].sort((a, b) => (b.carriere!.salaireMensuel) - (a.carriere!.salaireMensuel)).slice(0, 5);

  return (
    <div className="page space-y-6">
      <section className="turn-bar">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-sm text-white/60">{s.nomSession}, année {annee}</p>
            <h1 className="font-display text-3xl md:text-4xl mt-1">{terminee ? "Promotion terminée" : etape.nom}</h1>
            {!terminee && (
              <ol className="flex flex-wrap gap-1.5 mt-4" aria-label="Étapes de l'année">
                {ETAPES.map((e, i) => (
                  <li key={e.id} className={`step-pill ${i === etapeIndex ? "is-current" : i < etapeIndex ? "is-done" : ""}`}>{e.nom}</li>
                ))}
              </ol>
            )}
          </div>
          <dl className="grid grid-cols-3 gap-x-8 gap-y-3">
            <Stat label="Scolarisés" value={scolarises.length} />
            <Stat label="Renvoyés" value={renvoyes.length} />
            <Stat label="Au travail" value={auTravail.length} />
          </dl>
        </div>
        {!terminee && (
          <button onClick={avancer} className="bell mt-6 w-full sm:w-auto sm:px-8">{etape.bouton}</button>
        )}
      </section>

      <p className="text-sm text-slate max-w-[80ch]">
        Règles : pas de redoublement. Un élève dont la moyenne de l&apos;année est sous {SEUIL_RENVOI}, ou qui échoue au BEPC
        (en 3e) ou au Bac (en Terminale), est renvoyé définitivement. On suit chaque élève jusqu&apos;à son premier emploi.
      </p>

      {terminee && (
        <section className="card p-6">
          <h2 className="font-display text-2xl">Tous les élèves ont quitté l&apos;Académie</h2>
          <p className="text-sm text-slate mt-1">
            Sur {eleves.length} élèves entrés en 3e, {auTravail.length} ont obtenu un emploi et {renvoyes.length} ont été renvoyés.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <Link href="/carrieres" className="btn-primary">Voir les métiers</Link>
            <Link href="/" className="btn-ghost">Nouvelle promotion</Link>
          </div>
        </section>
      )}

      {bilan && (bilan.renvoyes.length > 0 || bilan.embauches.length > 0) && (
        <section className="grid lg:grid-cols-2 gap-6">
          {bilan.renvoyes.length > 0 && (
            <div className="card p-5">
              <h2 className="font-display text-xl">Renvoyés à la fin de {bilan.annee}</h2>
              <p className="text-sm text-slate">{bilan.renvoyes.length} élève{bilan.renvoyes.length > 1 ? "s" : ""} quitte{bilan.renvoyes.length > 1 ? "nt" : ""} l&apos;Académie.</p>
              <ul className="mt-3 divide-y divide-line max-h-80 overflow-y-auto scrollbar-thin">
                {bilan.renvoyes.map((r) => (
                  <li key={r.matricule} className="py-2">
                    <Link href={`/eleves/${r.matricule}`} className="text-sm font-semibold hover:underline">{r.nom}</Link>
                    <span className="text-sm text-slate">, {s.eleves[r.matricule] ? nomClasseEleve(s, s.eleves[r.matricule]) : nomNiveau(r.niveau)}</span>
                    <p className="text-xs text-redpen">{r.motif.replace(/^Renvoyé\(e\) : /, "")}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {bilan.embauches.length > 0 && (
            <div className="card p-5">
              <h2 className="font-display text-xl">Premier emploi</h2>
              <p className="text-sm text-slate">{bilan.embauches.length} ancien{bilan.embauches.length > 1 ? "s" : ""} élève{bilan.embauches.length > 1 ? "s" : ""} entre{bilan.embauches.length > 1 ? "nt" : ""} dans la vie active.</p>
              <ul className="mt-3 divide-y divide-line max-h-80 overflow-y-auto scrollbar-thin">
                {bilan.embauches.map((r) => (
                  <li key={r.matricule} className="py-2 flex justify-between gap-3">
                    <span>
                      <Link href={`/eleves/${r.matricule}`} className="text-sm font-semibold hover:underline">{r.nom}</Link>
                      <span className="block text-xs text-slate">{r.metier}, {r.entreprise}</span>
                    </span>
                    <span className="text-sm tabular-nums whitespace-nowrap">{fcfa(r.salaire)}/mois</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="grid lg:grid-cols-2 gap-6 items-start">
        {!terminee && (
          <div className="card p-5">
            <h2 className="font-display text-xl">Sous la barre des {SEUIL_RENVOI}</h2>
            {enDanger.length ? (
              <>
                <p className="text-sm text-slate">
                  {enDanger.length} élève{enDanger.length > 1 ? "s" : ""} ser{enDanger.length > 1 ? "aient" : "ait"} renvoyé{enDanger.length > 1 ? "s" : ""} si l&apos;année s&apos;arrêtait aujourd&apos;hui.
                </p>
                <ul className="mt-3 divide-y divide-line max-h-80 overflow-y-auto scrollbar-thin">
                  {enDanger.map(({ e, m }) => (
                    <li key={e.matricule} className="py-2 flex justify-between gap-3 text-sm">
                      <Link href={`/eleves/${e.matricule}`} className="hover:underline">{e.prenom} {e.nom} <span className="text-slate">, {nomClasseEleve(s, e)}</span></Link>
                      <span className="tabular-nums font-semibold text-redpen">{n1(m)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-slate mt-1">
                {s.anneeCourante.etapeCourante === "T1" ? "Aucune note pour cette année : simule le premier trimestre." : "Aucun élève sous la barre pour l'instant."}
              </p>
            )}
          </div>
        )}

        <div className="card p-5">
          <h2 className="font-display text-xl">Où en sont les élèves</h2>
          <table className="w-full text-sm mt-3">
            <tbody>
              {[...parNiveau.entries()].sort((a, b) => b[1] - a[1]).map(([niveau, n]) => (
                <tr key={niveau} className="border-t border-line">
                  <td className="py-2">{nomNiveau(niveau)}</td>
                  <td className="py-2 text-right tabular-nums">{n}</td>
                </tr>
              ))}
              {auTravail.length > 0 && (
                <tr className="border-t border-line"><td className="py-2">Au travail</td><td className="py-2 text-right tabular-nums">{auTravail.length}</td></tr>
              )}
              {renvoyes.length > 0 && (
                <tr className="border-t border-line text-redpen"><td className="py-2">Renvoyés</td><td className="py-2 text-right tabular-nums">{renvoyes.length}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {meilleursSalaires.length > 0 && (
          <div className="card p-5">
            <h2 className="font-display text-xl">Meilleurs salaires de départ</h2>
            <ul className="mt-3 divide-y divide-line">
              {meilleursSalaires.map((e) => (
                <li key={e.matricule} className="py-2 flex justify-between gap-3 text-sm">
                  <span>
                    <Link href={`/eleves/${e.matricule}`} className="font-semibold hover:underline">{e.prenom} {e.nom}</Link>
                    <span className="block text-xs text-slate">{e.carriere!.nom}, {e.carriere!.entreprise}</span>
                  </span>
                  <span className="tabular-nums whitespace-nowrap">{fcfa(e.carriere!.salaireMensuel)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs text-white/55">{label}</dt>
      <dd className="font-display text-3xl tabular-nums">{value}</dd>
    </div>
  );
}
