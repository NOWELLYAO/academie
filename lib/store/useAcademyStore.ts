"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { idbStorage } from "./storage";
import { EvaluationDef, Session, SubjectKey } from "../models/types";
import { genererSession } from "../engines/generation";
import {
  etapeSuivante,
  genererNotesPourNiveau,
  organiserExamenPourNiveau,
  organiserOrientationPourNiveau,
} from "../engines/simulation";
import {
  calculerMoyenneTrimestre,
  creerEvaluation,
  genererNotesAutomatiques,
  saisirNote,
} from "../engines/grading";
import { mulberry32, newSeed } from "../utils/random";
import { construireResumeEtape } from "../engines/resume";
import { scoreDuDomaine } from "../engines/domaines";
import { crediterEleve, MONTANTS_CONCOURS, MONTANT_ADMISSION_EXCELLENCE } from "../engines/finances";
import { v4 as uuid } from "uuid";
import { assurerDirector, faireAvancerMonde } from "../engines/directeur";
import { simulerDestineesAnnee } from "../engines/deepSimulation";
import { simulerLegacyAnnee, preparerGenerationSuivante } from "../engines/legacy";
import { simulerCivilisationAnnee, simulerCivilisationNAnnees } from "../engines/civilisation";

/** Ce qui s'est passé pendant la dernière étape simulée. */
export interface BilanEtape {
  etape: string;
  annee: string;
  resume: string;
  renvoyes: { matricule: string; nom: string; niveau: string; motif: string }[];
  embauches: { matricule: string; nom: string; metier: string; entreprise: string; salaire: number }[];
}

interface AcademyState {
  session: Session | null;
  sessionsHistorique: { id: string; nom: string; dateCreation: string }[];
  dernierResume: string | null;
  dernierBilan: BilanEtape | null;
  nouvelleSession: (nom: string) => void;
  avancerEtape: () => void;
  reinitialiser: () => void;
  creerEvaluationManuelle: (
    classeId: string,
    matiere: SubjectKey,
    type: EvaluationDef["type"],
    bareme: 10 | 20,
    coefficient: number
  ) => string;
  enregistrerNote: (evaluationId: string, matricule: string, valeur: number) => void;
  genererNotesAleatoiresEvaluation: (evaluationId: string) => void;
  toggleFavori: (matricule: string) => void;
  viderFavoris: () => void;
  lancerConcours: (
    nom: string,
    domaine: "scientifique" | "litteraire" | "technologique" | "naturaliste" | "generale",
    niveaux: string[] | null,
    niveauLibelle: string,
    prestige?: boolean
  ) => void;
  genererNotesPourNiveau: (groupeCle: string) => number;
  organiserExamenPourNiveau: (groupeCle: string) => number;
  organiserOrientationPourNiveau: (groupeCle: string) => number;
  simulerLegacy: () => void;
  preparerGenerationSuivante: () => number;
  simulerCivilisation: () => void;
  simulerCivilisationNAnnees: (n: number) => number;
}

/** Recalcule et met à jour l'entrée de moyenne trimestrielle d'un élève
 * après une (ou plusieurs) saisie(s) de note, en la créant si besoin. */
function recalculerMoyenneEleve(
  session: Session,
  eleve: Session["eleves"][string],
  trimestre: 1 | 2 | 3,
  annee: string
) {
  const { parMatiere, moyenneGenerale } = calculerMoyenneTrimestre(eleve, trimestre, annee);
  let entree = eleve.moyennes.find((m) => m.trimestre === trimestre && m.annee === annee);
  if (!entree) {
    const classeActuelle = session.classes.find((c) => c.id === eleve.classeId);
    entree = {
      trimestre: trimestre as 1 | 2 | 3,
      annee,
      niveau: eleve.niveau,
      classeId: eleve.classeId,
      classeNom: classeActuelle?.nom ?? eleve.classeId,
      parMatiere: [],
      moyenneGenerale: 0,
      rangClasse: 0,
      rangEtablissement: 0,
      rangGeneration: 0,
    };
    eleve.moyennes.push(entree);
  }
  entree.parMatiere = parMatiere;
  entree.moyenneGenerale = moyenneGenerale;
}

function calculerBilan(session: Session) {
  const eleves = Object.values(session.eleves);
  return {
    totalDepart: eleves.length,
    passages: eleves.filter((e) => e.statut === "actif" && e.redoublements === 0).length,
    redoublements: eleves.filter((e) => e.redoublements > 0).length,
    recales: eleves.filter((e) => e.statut === "recale").length,
    // "Diplômés" = tout élève ayant un jour obtenu son diplôme post-bac,
    // qu'il soit encore en poste ou déjà retraité — jamais un chiffre qui
    // diminue avec le temps (ce serait comme si la retraite effaçait le
    // diplôme).
    diplomes: eleves.filter((e) => e.statut === "diplome" || e.statut === "retraite").length,
    retraites: eleves.filter((e) => e.statut === "retraite").length,
    enPostBac: eleves.filter((e) => e.statut === "universite").length,
    prepaScientifique: eleves.filter((e) => e.niveau === "PrepaScientifique").length,
    prepaLitteraire: eleves.filter((e) => e.niveau === "PrepaLitteraire").length,
    dut: eleves.filter((e) => e.niveau === "DUT").length,
    universitaires: eleves.filter((e) => e.niveau === "Universite").length,
    ecolesIngenieurs: eleves.filter((e) => e.niveau === "EcoleIngenieurs").length,
    admisPolytechnique: eleves.filter((e) => e.admissiblePolytechnique).length,
  };
}

export const useAcademyStore = create<AcademyState>()(
  persist(
    (set, get) => ({
      session: null,
      sessionsHistorique: [],
      dernierResume: null,
      dernierBilan: null,

      nouvelleSession: (nom: string) => {
        const seed = newSeed();
        const session = genererSession(seed, nom);
        assurerDirector(session);
        set((state) => ({
          session,
          dernierResume: null,
          dernierBilan: null,
          sessionsHistorique: [
            { id: session.id, nom: session.nomSession, dateCreation: session.dateCreation },
            ...state.sessionsHistorique,
          ].slice(0, 10),
        }));
      },

      avancerEtape: () => {
        const { session } = get();
        if (!session) return;
        const etapeAvant = session.anneeCourante.etapeCourante;
        const anneeAvant = session.anneeCourante.libelle;
        // Clone profond pour garantir la réactivité de zustand
        const clone: Session = JSON.parse(JSON.stringify(session));
        etapeSuivante(clone);
        assurerDirector(clone);
        if (clone.anneeCourante.libelle !== anneeAvant) {
          faireAvancerMonde(clone);
          simulerDestineesAnnee(clone);
          simulerLegacyAnnee(clone);
          simulerCivilisationAnnee(clone);
        }
        clone.bilan = calculerBilan(clone);
        const resume = construireResumeEtape(etapeAvant, anneeAvant, session, clone);

        const renvoyes: BilanEtape["renvoyes"] = [];
        const embauches: BilanEtape["embauches"] = [];
        Object.values(clone.eleves).forEach((e) => {
          const avant = session.eleves[e.matricule];
          if (!avant) return;
          if (e.statut === "recale" && avant.statut !== "recale") {
            renvoyes.push({
              matricule: e.matricule, nom: `${e.prenom} ${e.nom}`, niveau: avant.niveau,
              motif: e.historiqueOrientation.at(-1)?.motif ?? "",
            });
          }
          if (e.carriere && !avant.carriere) {
            embauches.push({
              matricule: e.matricule, nom: `${e.prenom} ${e.nom}`, metier: e.carriere.nom,
              entreprise: e.carriere.entreprise, salaire: e.carriere.salaireMensuel,
            });
          }
        });

        set({
          session: clone,
          dernierResume: resume,
          dernierBilan: { etape: etapeAvant, annee: anneeAvant, resume, renvoyes, embauches },
        });
      },

      reinitialiser: () => set({ session: null, dernierBilan: null, dernierResume: null }),

      creerEvaluationManuelle: (classeId, matiere, type, bareme, coefficientPropre) => {
        const { session } = get();
        if (!session) return "";
        const clone: Session = JSON.parse(JSON.stringify(session));
        const evaluation = creerEvaluation(
          classeId,
          matiere,
          type,
          bareme,
          coefficientPropre,
          clone.anneeCourante.trimestreCourant,
          clone.anneeCourante.libelle
        );
        clone.evaluations.push(evaluation);
        set({ session: clone });
        return evaluation.id;
      },

      enregistrerNote: (evaluationId, matricule, valeur) => {
        const { session } = get();
        if (!session) return;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const evaluation = clone.evaluations.find((e) => e.id === evaluationId);
        if (!evaluation) return;
        saisirNote(clone, evaluation, matricule, valeur);

        const eleve = clone.eleves[matricule];
        if (eleve) recalculerMoyenneEleve(clone, eleve, evaluation.trimestre, evaluation.annee);

        set({ session: clone });
      },

      genererNotesAleatoiresEvaluation: (evaluationId: string) => {
        const { session } = get();
        if (!session) return;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const evaluation = clone.evaluations.find((e) => e.id === evaluationId);
        if (!evaluation) return;
        const classe = clone.classes.find((c) => c.id === evaluation.classeId);
        if (!classe) return;

        const rng = mulberry32(Math.floor(Math.random() * 2 ** 31));
        genererNotesAutomatiques(rng, clone, evaluation, classe);

        classe.matricules.forEach((matricule) => {
          const eleve = clone.eleves[matricule];
          if (eleve) recalculerMoyenneEleve(clone, eleve, evaluation.trimestre, evaluation.annee);
        });

        set({ session: clone });
      },

      viderFavoris: () => {
        const { session } = get();
        if (!session) return;
        set({ session: { ...session, favoris: [] } });
      },

      toggleFavori: (matricule: string) => {
        const { session } = get();
        if (!session) return;
        const clone: Session = JSON.parse(JSON.stringify(session));
        if (!clone.favoris) clone.favoris = [];
        const idx = clone.favoris.indexOf(matricule);
        if (idx === -1) clone.favoris.push(matricule);
        else clone.favoris.splice(idx, 1);
        set({ session: clone });
      },

      lancerConcours: (nom, domaine, niveaux, niveauLibelle, prestige) => {
        const { session } = get();
        if (!session) return;
        const clone: Session = JSON.parse(JSON.stringify(session));

        // Le Concours X / Polytechnique est réservé aux séries scientifiques
        // (prépa MPSI, jamais série A) — imposé ici quel que soit le filtre
        // de niveau choisi dans l'interface, pour ne jamais laisser un profil
        // littéraire y concourir ou le remporter.
        const niveauxEffectifs = prestige ? ["PrepaScientifique"] : niveaux;

        const eligibles = Object.values(clone.eleves).filter((e) => {
          if (e.statut !== "actif" && e.statut !== "redoublant" && e.statut !== "universite") return false;
          if (niveauxEffectifs && !niveauxEffectifs.includes(e.niveau)) return false;
          return true;
        });

        const classement = eligibles
          .map((e) => ({
            matricule: e.matricule,
            nom: e.nom,
            prenom: e.prenom,
            score:
              domaine === "generale"
                ? e.moyennes[e.moyennes.length - 1]?.moyenneGenerale ?? 0
                : scoreDuDomaine(e, domaine),
          }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map((e, i) => ({ ...e, rang: i + 1 }));

        if (!clone.concours) clone.concours = [];
        clone.concours.unshift({
          id: uuid(),
          nom,
          domaine,
          niveauLibelle,
          annee: clone.anneeCourante.libelle,
          podium: classement,
        });

        classement.forEach((p) => {
          const montant = MONTANTS_CONCOURS[p.rang - 1];
          if (montant) {
            const eleve = clone.eleves[p.matricule];
            if (eleve) crediterEleve(eleve, montant, `${nom} — ${p.rang}${p.rang === 1 ? "er" : "e"} place`, clone.anneeCourante.libelle);
          }
        });

        // Le lauréat d'un concours prestigieux (Concours X / Polytechnique)
        // obtient en plus le statut d'admission d'excellence et une bourse
        // spéciale, garantissant sa réussite au concours GBINZIN plus tard.
        if (prestige && classement[0]) {
          const laureat = clone.eleves[classement[0].matricule];
          if (laureat) {
            laureat.admissiblePolytechnique = true;
            crediterEleve(
              laureat,
              MONTANT_ADMISSION_EXCELLENCE,
              `${nom} — Lauréat`,
              clone.anneeCourante.libelle
            );
          }
        }

        set({ session: clone });
      },

      genererNotesPourNiveau: (groupeCle: string) => {
        const { session } = get();
        if (!session) return 0;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const matieresGenerees = genererNotesPourNiveau(clone, groupeCle);
        set({ session: clone });
        return matieresGenerees;
      },

      organiserExamenPourNiveau: (groupeCle: string) => {
        const { session } = get();
        if (!session) return 0;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const traites = organiserExamenPourNiveau(clone, groupeCle);
        set({ session: clone });
        return traites;
      },

      organiserOrientationPourNiveau: (groupeCle: string) => {
        const { session } = get();
        if (!session) return 0;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const traites = organiserOrientationPourNiveau(clone, groupeCle);
        set({ session: clone });
        return traites;
      },

      simulerLegacy: () => {
        const { session } = get();
        if (!session) return;
        const clone: Session = JSON.parse(JSON.stringify(session));
        simulerLegacyAnnee(clone);
        set({ session: clone });
      },

      preparerGenerationSuivante: () => {
        const { session } = get();
        if (!session) return 0;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const count = preparerGenerationSuivante(clone);
        set({ session: clone });
        return count;
      },

      simulerCivilisation: () => {
        const { session } = get();
        if (!session) return;
        const clone: Session = JSON.parse(JSON.stringify(session));
        simulerCivilisationAnnee(clone);
        set({ session: clone });
      },

      simulerCivilisationNAnnees: (n: number) => {
        const { session } = get();
        if (!session) return 0;
        const clone: Session = JSON.parse(JSON.stringify(session));
        const count = simulerCivilisationNAnnees(clone, n);
        set({ session: clone });
        return count;
      },
    }),
    {
      name: "academie-session-storage",
      storage: idbStorage<Pick<AcademyState, "session" | "sessionsHistorique" | "dernierResume" | "dernierBilan">>(),
      partialize: (state) => ({
        session: state.session,
        sessionsHistorique: state.sessionsHistorique,
        dernierResume: state.dernierResume,
        dernierBilan: state.dernierBilan,
      }),
    }
  )
);

/** Vrai une fois la sauvegarde rechargée depuis IndexedDB. */
export function useSauvegardeChargee(): boolean {
  return useSyncExternalStore(
    (onChange) => useAcademyStore.persist.onFinishHydration(onChange),
    () => useAcademyStore.persist.hasHydrated(),
    () => false
  );
}
