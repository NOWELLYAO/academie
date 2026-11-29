"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";
import type { Eleve, GameActionId, Session } from "@/lib/models/types";
import type { DecisionId } from "@/lib/engines/directeur";
import {
  ACTIONS, FCFA_PAR_POINT_RECOMPENSE, NOMBRE_CHAPITRES,
  actionsDebloquees, chanceDefi, elevesActifs, elevesALaUne, moyenne, ResultatAction,
} from "@/lib/engines/gameplay";
import { matieresDuNiveau, NOM_NIVEAU } from "@/lib/data/subjects";
import { qualifierPotentiel, qualifierVolatilite } from "@/lib/engines/potential";
import RecapTour from "@/components/jeu/RecapTour";

/* ---------------------------------------------------------------- helpers */

const fcfa = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M FCFA`
    : `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

/** Nombre au format français, une décimale. */
const n1 = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const ETAPES = [
  { id: "T1", nom: "Trimestre 1", bouton: "Simuler le trimestre 1" },
  { id: "T2", nom: "Trimestre 2", bouton: "Simuler le trimestre 2" },
  { id: "T3", nom: "Trimestre 3", bouton: "Simuler le trimestre 3" },
  { id: "examen", nom: "Examens", bouton: "Passer les examens" },
  { id: "orientation", nom: "Orientation", bouton: "Orienter les élèves" },
  { id: "annee_suivante", nom: "Rentrée", bouton: "Commencer la nouvelle année" },
];

const DECISIONS: { id: DecisionId; icon: string; titre: string; cout: number; texte: string }[] = [
  { id: "soutien", icon: "🛟", titre: "Plan de soutien", cout: 5_000_000, texte: "Les élèves sous 10/20 renforcent leurs points faibles." },
  { id: "excellence", icon: "🏆", titre: "Programme d'excellence", cout: 8_000_000, texte: "Les élèves à 14/20 et plus accélèrent dans leurs points forts." },
  { id: "laboratoire", icon: "🧪", titre: "Laboratoire", cout: 12_000_000, texte: "Informatique et créativité pour tous. Grosse réputation." },
  { id: "mentorat", icon: "🤝", titre: "Réseau de mentorat", cout: 6_000_000, texte: "Leadership et résilience pour les plus ambitieux." },
  { id: "orientation", icon: "🧭", titre: "Cellule d'orientation", cout: 4_000_000, texte: "Tous les élèves apprennent un peu plus vite." },
  { id: "international", icon: "🌍", titre: "Programme international", cout: 10_000_000, texte: "Curiosité et ouverture pour toute la promotion." },
  { id: "bourses", icon: "🎓", titre: "Fonds de bourses", cout: 7_000_000, texte: "Filet de sécurité pour les élèves en difficulté financière." },
  { id: "innovation", icon: "🚀", titre: "Incubateur", cout: 15_000_000, texte: "Forte créativité pour tous. Grosse réputation." },
];

/* ---------------------------------------------------------------- page */

export default function JeuPage() {
  const s = useAcademyStore((x) => x.session);
  const jouer = useAcademyStore((x) => x.executerActionJeu);
  const proteger = useAcademyStore((x) => x.protegerEleveDirecteur);
  const choisir = useAcademyStore((x) => x.resoudreEvenementDirecteur);
  const investir = useAcademyStore((x) => x.appliquerDecisionDirecteur);
  const avancer = useAcademyStore((x) => x.avancerEtape);
  const recap = useAcademyStore((x) => x.dernierRecap);
  const fermerRecap = useAcademyStore((x) => x.fermerRecap);

  // Arrivée depuis une fiche élève : /jeu?eleve=MATRICULE
  const [selection, setSelection] = useState<string>(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("eleve") ?? ""
  );
  const [resultat, setResultat] = useState<(ResultatAction & { cible: string; action: GameActionId }) | null>(null);
  const [recherche, setRecherche] = useState("");
  const [investOuvert, setInvestOuvert] = useState(false);

  const une = useMemo(() => (s ? elevesALaUne(s) : null), [s]);
  const resultatsRecherche = useMemo(() => {
    if (!s || recherche.trim().length < 2) return [];
    const q = recherche.trim().toLowerCase();
    return elevesActifs(s)
      .filter((e) => `${e.prenom} ${e.nom} ${e.matricule}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [s, recherche]);

  if (!s) {
    return (
      <div className="page">
        <div className="card p-8 max-w-xl">
          <h1 className="font-display text-3xl">Aucune partie en cours</h1>
          <p className="text-slate mt-2">Crée une génération de 600 élèves pour commencer.</p>
          <Link href="/" className="btn-primary mt-5 inline-flex">Créer une partie</Link>
        </div>
      </div>
    );
  }

  const d = s.directeur;
  const g = s.jeu;
  if (!d || !g || !une) return <div className="page">Préparation de la partie…</div>;

  const actifs = elevesActifs(s);
  const etapeIndex = ETAPES.findIndex((e) => e.id === s.anneeCourante.etapeCourante);
  const etape = ETAPES[etapeIndex] ?? ETAPES[0];
  const eleve: Eleve | undefined = s.eleves[selection] ?? une.talents[0];
  const debloquees = actionsDebloquees(g);
  const evenement = d.pendingEvent && !d.pendingEvent.resolved ? d.pendingEvent : null;
  const investiCetteAnnee = d.anneeDerniereDecision === s.anneeCourante.libelle;
  const scolariteTerminee = actifs.length === 0;

  const agir = (id: GameActionId) => {
    if (!eleve) return;
    const r = jouer(id, eleve.matricule);
    setResultat({ ...r, cible: eleve.matricule, action: id });
  };

  return (
    <div className="page space-y-6 pb-28 xl:pb-8">
      {recap && <RecapTour recap={recap} onClose={fermerRecap} />}

      {!scolariteTerminee && (
        <div className="xl:hidden fixed bottom-0 inset-x-0 md:left-[248px] z-30 bg-white/95 backdrop-blur border-t border-line px-4 py-3 safe-bottom flex items-center gap-3">
          <p className="text-xs text-slate flex-1">{g.actionPoints} action{g.actionPoints > 1 ? "s" : ""} restante{g.actionPoints > 1 ? "s" : ""}</p>
          <button onClick={avancer} className="bell py-3 px-5 text-sm">{etape.bouton}</button>
        </div>
      )}

      {/* ------------------------------------------------ barre de tour */}
      <section className="turn-bar">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-sm text-white/60">{s.nomSession} — {s.anneeCourante.libelle}</p>
            <h1 className="font-display text-3xl md:text-4xl mt-1">{etape.nom}</h1>
            <ol className="flex flex-wrap gap-1.5 mt-4" aria-label="Étapes de l'année">
              {ETAPES.map((e, i) => (
                <li key={e.id} className={`step-pill ${i === etapeIndex ? "is-current" : i < etapeIndex ? "is-done" : ""}`}>
                  {e.nom}
                </li>
              ))}
            </ol>
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-3">
            <Stat label="Actions" value={`${g.actionPoints} / ${g.maxActionPoints}`} />
            <Stat label="Points" value={g.score.toLocaleString("fr-FR")} />
            <Stat label="Budget" value={fcfa(d.budget)} />
            <Stat label="Réputation" value={`${d.reputAcademie}/100`} />
          </dl>
        </div>
      </section>

      {g.victory && (
        <div className="card p-5 border-brass bg-brass-soft">
          <p className="font-display text-2xl">Tu as terminé les {NOMBRE_CHAPITRES} chapitres.</p>
          <p className="text-sm text-slate mt-1">Ta génération entre dans la légende. Tu peux continuer à jouer pour suivre leurs destinées.</p>
        </div>
      )}

      {scolariteTerminee && (
        <div className="card p-6">
          <p className="font-display text-2xl">Toute ta promotion a quitté l&apos;Académie.</p>
          <p className="text-sm text-slate mt-1">Il n&apos;y a plus d&apos;élève à accompagner. Découvre ce qu&apos;ils sont devenus.</p>
          <div className="flex gap-2 mt-4">
            <Link href="/carrieres" className="btn-primary">Voir les carrières</Link>
            <Link href="/hall-of-fame" className="btn-ghost">Hall of Fame</Link>
          </div>
        </div>
      )}

      <div className="grid xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          {/* ------------------------------------------------ événement */}
          {evenement && (
            <section className="card p-5 md:p-6 border-brass">
              <div className="flex gap-4">
                <span className="text-3xl" aria-hidden>{evenement.icon}</span>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl">{evenement.title.replace(/^\S+\s/, "")}</h2>
                  <p className="text-sm text-slate mt-1 max-w-[70ch]">{evenement.body}</p>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-3 mt-5">
                {evenement.choices.map((c) => (
                  <button key={c.id} onClick={() => { choisir(c.id); if (evenement.matricule) setSelection(evenement.matricule); }} className="choice">
                    <span className="font-semibold">{c.label}</span>
                    <span className="text-xs text-slate mt-1">{c.description}</span>
                    <span className="text-xs mt-3 text-ink">{c.consequence}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ------------------------------------------------ choix de l'élève */}
          <section className="card p-5 md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-display text-2xl">Choisis un élève</h2>
              <div className="relative w-full sm:w-72">
                <input
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                  placeholder="Chercher un élève par nom…"
                  className="input w-full"
                  aria-label="Chercher un élève"
                />
                {resultatsRecherche.length > 0 && (
                  <ul className="absolute z-20 mt-1 w-full card p-1 shadow-lg">
                    {resultatsRecherche.map((e) => (
                      <li key={e.matricule}>
                        <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-paper text-sm flex justify-between"
                          onClick={() => { setSelection(e.matricule); setRecherche(""); }}>
                          <span>{e.prenom} {e.nom}</span>
                          <span className="text-slate tabular-nums">{n1(moyenne(e))}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-4 mt-5">
              <Groupe titre="Les meilleurs" aide="Les têtes de classe actuelles." eleves={une.talents} s={s} selection={eleve?.matricule} onSelect={setSelection} />
              <Groupe titre="En difficulté" aide="Sous la moyenne : un coup de pouce peut tout changer." eleves={une.fragiles} s={s} selection={eleve?.matricule} onSelect={setSelection} />
              <Groupe titre="Profils discrets" aide="Des élèves moyens, peut-être sous-estimés. Change à chaque étape." eleves={une.discrets} s={s} selection={eleve?.matricule} onSelect={setSelection} />
            </div>
            {d.protectedStudents.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold">Tes protégés <span className="text-slate font-normal">({d.protectedStudents.length}/10)</span></p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {d.protectedStudents.map((m) => s.eleves[m]).filter(Boolean).map((e) => (
                    <button key={e.matricule} onClick={() => setSelection(e.matricule)}
                      className={`chip ${eleve?.matricule === e.matricule ? "is-active" : ""}`}>
                      ★ {e.prenom} {e.nom[0]}. <span className="tabular-nums text-slate">{n1(moyenne(e))}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* ------------------------------------------------ fiche + actions */}
          {eleve && (
            <section className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6">
              <FicheEleve s={s} eleve={eleve} onProteger={() => proteger(eleve.matricule)} />
              <div className="space-y-3">
                <h2 className="font-display text-2xl">Agir sur {eleve.prenom}</h2>
                {g.actionPoints === 0 && (
                  <p className="text-sm text-slate">Tu as utilisé toutes tes actions. Termine le tour pour voir leurs effets sur les notes.</p>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  {ACTIONS.map((a) => {
                    const verrou = !debloquees.includes(a.id);
                    const dejaObserve = a.id === "observer" && g.observes?.includes(eleve.matricule);
                    const tropCher = a.cout > d.budget;
                    const info = verrou
                      ? `Chapitre ${a.chapitre}`
                      : dejaObserve ? "Déjà observé"
                      : a.id === "defi" ? (g.observes?.includes(eleve.matricule) ? `${Math.round(chanceDefi(s, eleve.matricule) * 100)} % de réussite` : "Chance inconnue")
                      : a.cout ? fcfa(a.cout) : "Gratuit";
                    return (
                      <button key={a.id} onClick={() => agir(a.id)}
                        disabled={verrou || dejaObserve || tropCher || g.actionPoints <= 0}
                        className="action">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-2xl" aria-hidden>{verrou ? "🔒" : a.icon}</span>
                          <span className="text-xs text-slate">{info}</span>
                        </span>
                        <span className="font-semibold mt-3">{a.titre}</span>
                        <span className="text-xs text-slate mt-1 leading-relaxed">{a.description}</span>
                      </button>
                    );
                  })}
                </div>
                {resultat && <Resultat r={resultat} s={s} onClose={() => setResultat(null)} />}
              </div>
            </section>
          )}

          {/* ------------------------------------------------ investissement */}
          <section className="card p-5 md:p-6">
            <button className="w-full flex items-center justify-between gap-4 text-left" onClick={() => setInvestOuvert(!investOuvert)} aria-expanded={investOuvert}>
              <span>
                <span className="font-display text-2xl block">Investissement de l&apos;année</span>
                <span className="text-sm text-slate">
                  {investiCetteAnnee
                    ? `Déjà fait pour ${s.anneeCourante.libelle} : ${DECISIONS.find((x) => x.id === d.decisions.at(-1)?.id)?.titre ?? "—"}.`
                    : "Un seul investissement par année scolaire. Il touche toute la promotion."}
                </span>
              </span>
              <span className="text-xl text-slate" aria-hidden>{investOuvert ? "−" : "+"}</span>
            </button>
            {investOuvert && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                {DECISIONS.map((x) => (
                  <button key={x.id} onClick={() => investir(x.id)} disabled={investiCetteAnnee || d.budget < x.cout} className="action min-h-0">
                    <span className="flex items-center justify-between"><span className="text-xl" aria-hidden>{x.icon}</span><span className="text-xs text-slate">{fcfa(x.cout)}</span></span>
                    <span className="font-semibold mt-2">{x.titre}</span>
                    <span className="text-xs text-slate mt-1">{x.texte}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ------------------------------------------------ colonne droite */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {!scolariteTerminee && (
            <div className="card p-5 hidden xl:block">
              <button onClick={avancer} className="bell w-full">
                {etape.bouton}
              </button>
              <p className="text-xs text-slate mt-3 text-center">
                {g.actionPoints > 0
                  ? `Il te reste ${g.actionPoints} action${g.actionPoints > 1 ? "s" : ""} pour cette étape.`
                  : "Toutes tes actions sont jouées."}
              </p>
            </div>
          )}

          <div className="card p-5">
            <p className="text-sm text-slate">Chapitre {g.chapter} sur {NOMBRE_CHAPITRES}</p>
            <h2 className="font-display text-2xl">{g.chapterTitle}</h2>
            <ul className="space-y-4 mt-4">
              {g.objectives.map((o) => {
                const pct = Math.min(100, Math.round((o.progression / o.cible) * 100));
                return (
                  <li key={o.id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className={o.complete ? "text-forest font-semibold" : "font-semibold"}>{o.complete ? "✓ " : ""}{o.titre}</span>
                      <span className="tabular-nums text-slate">{Math.min(o.progression, o.cible)}/{o.cible}</span>
                    </div>
                    <p className="text-xs text-slate mt-0.5">{o.description}</p>
                    <div className="bar mt-2"><div style={{ width: `${pct}%` }} /></div>
                    <p className="text-[11px] text-slate mt-1">Récompense : {o.reward.toLocaleString("fr-FR")} pts et {fcfa(o.reward * FCFA_PAR_POINT_RECOMPENSE)}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-xl">Le monde</h2>
            <p className="text-sm mt-1">{d.world.headline}</p>
            <p className="text-xs text-slate mt-2">Secteur porteur : <b className="text-ink">{d.world.secteurFort}</b></p>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-xl">Chronique</h2>
            <ul className="mt-3 space-y-3">
              {d.journal.slice(0, 5).map((j) => (
                <li key={j.id} className="border-l-2 border-line pl-3">
                  <p className="text-sm font-semibold">{j.title}</p>
                  <p className="text-xs text-slate mt-0.5">{j.body}</p>
                </li>
              ))}
              {!d.journal.length && <li className="text-sm text-slate">Les grands moments de ta génération s&apos;écriront ici.</li>}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- sous-composants */

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-white/55">{label}</dt>
      <dd className="font-display text-2xl tabular-nums whitespace-nowrap">{value}</dd>
    </div>
  );
}

function Groupe({ titre, aide, eleves, s, selection, onSelect }: {
  titre: string; aide: string; eleves: Eleve[]; s: Session; selection?: string; onSelect: (m: string) => void;
}) {
  const observes = s.jeu?.observes ?? [];
  const proteges = s.directeur?.protectedStudents ?? [];
  return (
    <div>
      <p className="text-sm font-semibold">{titre}</p>
      <p className="text-xs text-slate">{aide}</p>
      <ul className="mt-2 space-y-1.5">
        {eleves.map((e) => (
          <li key={e.matricule}>
            <button onClick={() => onSelect(e.matricule)} className={`pick ${selection === e.matricule ? "is-active" : ""}`}>
              <span className="truncate">
                {proteges.includes(e.matricule) && <span className="text-brass" aria-label="protégé">★ </span>}
                {e.prenom} {e.nom}
                {observes.includes(e.matricule) && <span className="text-slate" title="Observé"> · 👁</span>}
              </span>
              <span className="tabular-nums font-semibold">{n1(moyenne(e))}</span>
            </button>
          </li>
        ))}
        {!eleves.length && <li className="text-xs text-slate py-2">Personne pour l&apos;instant.</li>}
      </ul>
    </div>
  );
}

function Jauge({ label, value, cache }: { label: string; value: number; cache: boolean }) {
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-slate">{label}</span>
        <span className="tabular-nums font-semibold">{cache ? "?" : Math.round(value)}</span>
      </div>
      <div className={`bar mt-1 ${cache ? "is-hidden" : ""}`}><div style={{ width: cache ? "0%" : `${Math.min(100, value)}%` }} /></div>
    </div>
  );
}

function FicheEleve({ s, eleve, onProteger }: { s: Session; eleve: Eleve; onProteger: () => void }) {
  const d = s.directeur!;
  const p = d.psychologie[eleve.matricule];
  const observe = s.jeu?.observes?.includes(eleve.matricule) ?? false;
  const protege = d.protectedStudents.includes(eleve.matricule);
  const classe = s.classes.find((c) => c.id === eleve.classeId);
  const matieres = matieresDuNiveau(eleve.niveau);
  return (
    <article className="student-card self-start">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate">Matricule {eleve.matricule}</p>
          <h3 className="font-display text-2xl leading-tight">{eleve.prenom} {eleve.nom}</h3>
          <p className="text-sm text-slate">{NOM_NIVEAU[eleve.niveau] ?? eleve.niveau}{classe ? `, ${classe.nom}` : ""}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-display text-4xl tabular-nums leading-none">{n1(moyenne(eleve))}</p>
          <p className="text-xs text-slate">{eleve.moyennes.length ? "moyenne /20" : "niveau estimé /20"}</p>
        </div>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-2">
        {matieres.map((m) => (
          <div key={m.key} className="flex justify-between text-sm border-b border-dashed border-line py-1">
            <span className="text-slate">{m.nom}</span>
            <span className="tabular-nums font-semibold">{n1(eleve.competences[m.key] ?? 0)}</span>
          </div>
        ))}
        <div className="flex justify-between text-sm border-b border-dashed border-line py-1">
          <span className="text-slate">Assiduité</span>
          <span className="tabular-nums font-semibold">{Math.round(eleve.assiduite)} %</span>
        </div>
      </div>

      <div className={`mt-5 hidden-traits ${observe ? "" : "is-sealed"}`}>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold">Ce que les notes ne disent pas</p>
          {!observe && <p className="text-xs text-slate">Observe l&apos;élève pour révéler</p>}
        </div>
        {observe ? (
          <p className="text-sm mt-1">{qualifierPotentiel(eleve)}. {qualifierVolatilite(eleve)}.</p>
        ) : (
          <p className="text-sm mt-1 text-slate">Potentiel : ???</p>
        )}
        {p && (
          <div className="grid grid-cols-2 gap-x-5 gap-y-3 mt-3">
            <Jauge label="Résilience" value={p.resilience} cache={!observe} />
            <Jauge label="Gestion du stress" value={p.gestionStress} cache={!observe} />
            <Jauge label="Leadership" value={p.leadership} cache={!observe} />
            <Jauge label="Créativité" value={p.creativite} cache={!observe} />
          </div>
        )}
      </div>

      <button onClick={onProteger} className={`mt-5 w-full ${protege ? "btn-ghost" : "btn-brass"}`}
        disabled={!protege && d.protectedStudents.length >= 10}>
        {protege ? "Retirer de mes protégés" : d.protectedStudents.length >= 10 ? "Tu as déjà 10 protégés" : "★ Protéger cet élève"}
      </button>
    </article>
  );
}

function Resultat({ r, s, onClose }: { r: ResultatAction & { cible: string; action: GameActionId }; s: Session; onClose: () => void }) {
  const e = s.eleves[r.cible];
  const echec = r.reussite === false;
  return (
    <div className={`card p-4 ${!r.ok ? "border-line" : echec ? "border-redpen" : "border-forest"}`} role="status">
      <div className="flex justify-between gap-3">
        <p className="text-sm">
          <b>{!r.ok ? "Impossible" : echec ? "Raté" : "Fait"}</b>
          {r.ok && e ? ` — ${e.prenom} ${e.nom}` : ""}
          {r.ok && r.points ? <span className="text-slate"> (+{r.points} pts)</span> : null}
        </p>
        <button onClick={onClose} className="text-slate px-1" aria-label="Fermer">×</button>
      </div>
      <p className="text-sm text-slate mt-1">{r.message}</p>
      {!!r.changements?.length && (
        <ul className="mt-3 grid sm:grid-cols-2 gap-x-5 gap-y-1">
          {r.changements.map((c, i) => {
            const hausse = c.apres >= c.avant;
            return (
              <li key={i} className="flex justify-between text-sm tabular-nums">
                <span className="text-slate">{c.label}</span>
                <span>
                  {c.avant.toLocaleString("fr-FR")} → <b className={hausse ? "text-forest" : "text-redpen"}>{c.apres.toLocaleString("fr-FR")}</b>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
