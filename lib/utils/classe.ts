import type { Eleve, Session } from "../models/types";
import { NOM_NIVEAU } from "../data/subjects";

const SCOLARISE = ["actif", "redoublant", "universite"];

/**
 * Nom précis de la classe d'un élève (« 3e 4 », « Seconde C 2 »…).
 * Pour un élève qui a quitté l'Académie (renvoyé ou au travail), c'est sa
 * dernière classe fréquentée.
 */
export function nomClasseEleve(session: Session, e: Eleve): string {
  const classe = session.classes.find((c) => c.id === e.classeId);
  if (classe && SCOLARISE.includes(e.statut)) return classe.nom;
  return e.moyennes.at(-1)?.classeNom ?? classe?.nom ?? NOM_NIVEAU[e.niveau] ?? e.niveau;
}
