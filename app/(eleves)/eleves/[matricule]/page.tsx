"use client";

import { use } from "react";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";
import PageHeader from "@/components/PageHeader";
import CompetenceBars from "@/components/CompetenceBars";
import ParcoursCarte from "@/components/ParcoursCarte";
import EvolutionCharts from "@/components/EvolutionCharts";
import { NOM_NIVEAU } from "@/lib/data/subjects";
import { estObserve } from "@/lib/engines/gameplay";
import { qualifierPotentiel, qualifierVolatilite } from "@/lib/engines/potential";
import { genererAppreciation } from "@/lib/engines/narrative";
import { calculerBadges } from "@/lib/engines/badges";
import { formaterFCFA } from "@/lib/engines/finances";
import { LIBELLE_RESPONSABILITE, ICONE_SECTEUR } from "@/lib/data/metiers";
import { calculerBadgesCarriere } from "@/lib/engines/badgesCarriere";
import { exporterBulletinIndividuel } from "@/lib/export/pdf";
import FavoriteStar from "@/components/FavoriteStar";
import Avatar from "@/components/Avatar";
import FicheNotesComplete from "@/components/FicheNotesComplete";
import FicheDetailleeParNiveau from "@/components/FicheDetailleeParNiveau";
import { getDeepState, scoreDestinee } from "@/lib/engines/deepSimulation";

export default function ElevePage({
  params,
}: {
  params: Promise<{ matricule: string }>;
}) {
  const { matricule } = use(params);
  const session = useAcademyStore((s) => s.session);

  if (!session) return null;
  const eleve = session.eleves[matricule];

  if (!eleve) {
    return (
      <div className="p-5 md:p-10">
        <p className="text-slate text-sm">Élève introuvable.</p>
      </div>
    );
  }

  const derniere = eleve.moyennes[eleve.moyennes.length - 1];
  const nomClasse = session.classes.find((c) => c.id === eleve.classeId)?.nom ?? eleve.classeId;
  const appreciation = genererAppreciation(eleve);
  const badges = calculerBadges(eleve);
  const badgesCarriere = calculerBadgesCarriere(eleve, session.anneeCourante.libelle);

  return (
    <div className="p-5 md:p-10 max-w-5xl">
      <Link href="/eleves" className="text-xs text-slate hover:text-ink mb-4 inline-block">
        ← Recherche d&apos;élèves
      </Link>

      <div className="flex items-start justify-between flex-wrap gap-4 mb-2">
        <div className="flex items-center gap-4">
          <Avatar matricule={eleve.matricule} nom={eleve.nom} prenom={eleve.prenom} size={64} />
          <PageHeader
            eyebrow={`${eleve.matricule} · ${nomClasse}`}
            title={
              <span className="inline-flex items-center gap-2">
                {eleve.nom} {eleve.prenom}
                <FavoriteStar matricule={eleve.matricule} size="text-2xl" />
              </span>
            }
            description={`${eleve.statut === "retraite" ? "🌅 Retraité(e)" : eleve.statut === "diplome" ? "🎓 Diplômé" : eleve.anneePostBac ? `${NOM_NIVEAU[eleve.niveau]}${eleve.filiereDUT ? ` — ${eleve.filiereDUT}` : eleve.filiereUniversitaire ? ` — ${eleve.filiereUniversitaire}` : ""} (${eleve.anneePostBac}e année)` : NOM_NIVEAU[eleve.niveau]} · Origine ${eleve.pays}`}
          />
        </div>
        <div className="text-right">
          <div className="text-[11px] text-slate">Moyenne générale</div>
          <div className="font-display text-4xl text-ink">
            {derniere ? derniere.moyenneGenerale.toFixed(2) : "—"}
          </div>
          {derniere && (
            <div className="text-xs text-slate mt-1">
              Rang {derniere.rangClasse} classe · {derniere.rangGeneration} génération
            </div>
          )}
          <div className="mt-2 text-sm text-ink font-medium">
            💰 {formaterFCFA(eleve.solde ?? 0)}
            {eleve.boursier && <span className="ml-1.5 text-xs text-brass-ink">🎓 Boursier</span>}
          </div>
          <button
            onClick={() => exporterBulletinIndividuel(eleve, nomClasse, session.nomSession, appreciation)}
            className="mt-3 text-xs border border-ink text-ink px-3 py-1.5 hover:bg-paper-dim transition-colors"
          >
            Télécharger le bulletin PDF
          </button>
        </div>
      </div>

      <div className="border border-line bg-white rounded-xl rounded-2xl px-6 py-6 mb-8">
        <ParcoursCarte eleve={eleve} />
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <Link href={`/jeu?eleve=${eleve.matricule}`} className="btn-primary py-1.5 text-xs">Agir sur cet élève</Link>
        <span className="text-xs border border-gold text-ink px-2.5 py-1 bg-gold-soft/40">
          {estObserve(session, eleve.matricule) ? qualifierPotentiel(eleve) : "Potentiel : à observer"}
        </span>
        <span className="text-xs border border-line text-slate px-2.5 py-1">
          {estObserve(session, eleve.matricule) ? qualifierVolatilite(eleve) : "Trajectoire : à observer"}
        </span>
        {eleve.admissiblePolytechnique && (
          <span className="text-xs border border-forest text-forest px-2.5 py-1 bg-forest-soft/50">
            Admission d&apos;excellence
          </span>
        )}
        {badges.map((b) => (
          <span
            key={b.titre}
            title={b.description}
            className="text-xs border border-ink text-ink px-2.5 py-1 bg-paper-dim"
          >
            {b.icone} {b.titre}
          </span>
        ))}
      </div>

      {session.directeur?.deep?.destinies?.[eleve.matricule] && (() => {
        const dest = getDeepState(session).destinies[eleve.matricule];
        const archetypes: Record<string,string> = {leader:"Leader",expert:"Expert",entrepreneur:"Entrepreneur",chercheur:"Chercheur",humaniste:"Humaniste",explorateur:"Explorateur",artisan:"Bâtisseur"};
        return <div className="border border-gold bg-gold-soft/20 p-5 mb-8">
          <div className="flex flex-wrap justify-between gap-4 items-start"><div><div className="text-xs text-slate">🔮 Projection de destinée</div><h2 className="font-display text-xl mt-1">{archetypes[dest.archetype]} · {scoreDestinee(session, eleve).toFixed(0)} points</h2><p className="text-xs text-slate mt-1">Une trajectoire vivante, influencée par les résultats, les relations et le monde.</p></div><div className="text-right text-xs"><div>Réputation <b>{dest.reputation}</b></div><div>Influence <b>{dest.influence}</b></div></div></div>
          <div className="grid grid-cols-3 gap-3 mt-5 text-xs"><div><div className="text-slate">Satisfaction</div><div className="font-medium mt-1">{dest.satisfaction}/100</div></div><div><div className="text-slate">Réseau</div><div className="font-medium mt-1">{dest.reseau}/100</div></div><div><div className="text-slate">Risque</div><div className="font-medium mt-1">{dest.risque}/100</div></div></div>
          {dest.moments.length>0 && <div className="mt-5 border-t border-gold/40 pt-4"><div className="text-xs text-slate mb-2">Moments déterminants</div><div className="space-y-2">{dest.moments.slice(0,4).map((m,i)=><div key={i} className="text-xs"><span className="font-medium">{m.annee} · {m.titre}</span><span className="text-slate"> — {m.texte}</span></div>)}</div></div>}
        </div>;
      })()}

      <div className="border-l-2 border-gold bg-white/60 px-5 py-4 mb-10">
        <div className="text-[11px] text-slate mb-1.5">
          Appréciation du conseil de classe
        </div>
        <p className="font-display text-base text-ink leading-relaxed italic">
          &laquo; {appreciation} &raquo;
        </p>
      </div>

      <h2 className="font-display text-lg text-ink mb-1">📋 Fiche de notes complète</h2>
      <p className="text-xs text-slate mb-3">
        Toutes les années effectuées depuis la 3e, doublées ou non, avec moyenne, rangs et
        commentaire de chaque année.
      </p>
      <div className="mb-10">
        <FicheNotesComplete eleve={eleve} />
      </div>

      <h2 className="font-display text-lg text-ink mb-1">🗂️ Notes détaillées par niveau</h2>
      <p className="text-xs text-slate mb-3">
        Sélectionnez une année : toutes les matières, les trois trimestres, avec le rang exact
        dans la classe et dans le niveau pour chacune.
      </p>
      <div className="mb-10">
        <FicheDetailleeParNiveau session={session} eleve={eleve} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div>
          <h2 className="font-display text-lg text-ink mb-3">Évolution</h2>
          <EvolutionCharts eleve={eleve} />

          <h2 className="font-display text-lg text-ink mt-8 mb-3">Compétences</h2>
          <div className="border border-line bg-white rounded-xl rounded-2xl p-5">
            <CompetenceBars competences={eleve.competences} />
          </div>
        </div>

        <div>
          <h2 className="font-display text-lg text-ink mb-3">Historique d&apos;orientation</h2>
          <div className="border border-line bg-white rounded-xl rounded-2xl divide-y divide-line mb-8">
            {eleve.historiqueOrientation.length === 0 ? (
              <p className="text-sm text-slate p-4">Aucune orientation enregistrée pour l&apos;instant.</p>
            ) : (
              [...eleve.historiqueOrientation].reverse().map((o, i) => (
                <div key={i} className="px-4 py-3">
                  <div className="text-sm text-ink">
                    {o.niveauOrigine} → {o.niveauDestination}
                  </div>
                  <div className="text-xs text-slate mt-0.5">{o.motif}</div>
                  <div className="text-[11px] text-slate/70 mt-0.5">{o.annee}</div>
                </div>
              ))
            )}
          </div>

          <h2 className="font-display text-lg text-ink mb-3">Journal des événements</h2>
          <div className="border border-line bg-white rounded-xl rounded-2xl divide-y divide-line">
            {eleve.evenements.length === 0 ? (
              <p className="text-sm text-slate p-4">Aucun événement particulier pour l&apos;instant.</p>
            ) : (
              [...eleve.evenements].reverse().map((ev) => (
                <div key={ev.id} className="px-4 py-3">
                  <p className="text-sm text-ink">{ev.description}</p>
                  <p className="text-[11px] text-slate mt-0.5">
                    Trimestre {ev.trimestre} · {ev.annee}
                  </p>
                </div>
              ))
            )}
          </div>

          <h2 className="font-display text-lg text-ink mt-8 mb-3">💰 Historique financier</h2>
          <div className="border border-line bg-white rounded-xl rounded-2xl divide-y divide-line">
            {!eleve.historiqueFinancier || eleve.historiqueFinancier.length === 0 ? (
              <p className="text-sm text-slate p-4">Aucune récompense perçue pour l&apos;instant.</p>
            ) : (
              eleve.historiqueFinancier.map((t) => (
                <div key={t.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-ink">{t.motif}</p>
                    <p className="text-[11px] text-slate mt-0.5">
                      {t.trimestre ? `Trimestre ${t.trimestre} · ` : ""}
                      {t.annee}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-forest shrink-0">
                    +{formaterFCFA(t.montant)}
                  </span>
                </div>
              ))
            )}
          </div>

          {eleve.carriere && (
            <>
              <h2 className="font-display text-lg text-ink mt-8 mb-3">💼 Carrière</h2>
              <div className="border border-gold bg-gold-soft/20 px-4 py-3 mb-3">
                <div className="font-display text-base text-ink">
                  {ICONE_SECTEUR[eleve.carriere.secteur] ?? ""} {eleve.carriere.nom}
                </div>
                <div className="text-xs text-slate">
                  {eleve.carriere.entreprise} · {LIBELLE_RESPONSABILITE[eleve.carriere.niveauResponsabilite as 1 | 2 | 3 | 4 | 5]}
                  {eleve.carriere.typeCarriere === "entrepreneur" && " · Entrepreneur"}
                  {eleve.specialiteIngenieur && ` · Spécialité ${eleve.specialiteIngenieur}`}
                </div>
                <div className="text-sm font-medium text-ink mt-1">
                  {formaterFCFA(eleve.carriere.salaireMensuel)} / mois
                </div>
                {eleve.marie && (
                  <div className="text-xs text-slate mt-1">
                    💍 Marié(e) depuis {eleve.anneeMariage}
                    {eleve.conjointMatricule && (
                      <>
                        {" "}
                        à{" "}
                        <Link href={`/eleves/${eleve.conjointMatricule}`} className="text-ink hover:text-brass-ink border-b border-gold">
                          {session.eleves[eleve.conjointMatricule]?.nom} {session.eleves[eleve.conjointMatricule]?.prenom}
                        </Link>
                      </>
                    )}
                  </div>
                )}
                {badgesCarriere.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {badgesCarriere.map((b) => (
                      <span
                        key={b.titre}
                        title={b.description}
                        className="text-[11px] border border-ink text-ink px-2 py-0.5 bg-paper-dim"
                      >
                        {b.icone} {b.titre}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="border border-line bg-white rounded-xl rounded-2xl divide-y divide-line">
                {eleve.carriere.historique.map((h, i) => (
                  <div key={i} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-ink">{h.motif}</p>
                      <p className="text-[11px] text-slate mt-0.5">{h.annee}</p>
                    </div>
                    <span className="text-sm font-medium text-ink shrink-0 tabular-nums">
                      {formaterFCFA(h.salaireMensuel)}/mois
                    </span>
                  </div>
                ))}
              </div>

              {(eleve.bourse || (eleve.patrimoine && eleve.patrimoine.length > 0)) && (
                <>
                  <h2 className="font-display text-lg text-ink mt-8 mb-3">📈 Patrimoine</h2>
                  {eleve.bourse && (
                    <div className="border border-line bg-white rounded-xl rounded-2xl px-4 py-3 mb-3">
                      <div className="text-xs text-slate mb-0.5">
                        Portefeuille boursier
                      </div>
                      <div className="text-base font-medium text-ink">
                        {formaterFCFA(eleve.bourse.valeur)}
                      </div>
                      {eleve.bourse.historique[0] && (
                        <div className="text-[11px] text-slate mt-1">
                          Dernier mouvement ({eleve.bourse.historique[0].annee}) :{" "}
                          {eleve.bourse.historique[0].motif}
                        </div>
                      )}
                    </div>
                  )}
                  {eleve.patrimoine && eleve.patrimoine.length > 0 && (
                    <div className="border border-line bg-white rounded-xl rounded-2xl divide-y divide-line">
                      {eleve.patrimoine.map((bien) => (
                        <div key={bien.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm text-ink">
                              {bien.type === "voiture" && "🚗"} {bien.type === "maison" && "🏠"}
                              {bien.type === "terrain" && "🗺️"} {bien.type === "bijoux" && "💎"} {bien.nom}
                            </p>
                            <p className="text-[11px] text-slate mt-0.5">Acquis en {bien.anneeAchat}</p>
                          </div>
                          <span className="text-sm font-medium text-ink shrink-0 tabular-nums">
                            {formaterFCFA(bien.valeurAchat)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
