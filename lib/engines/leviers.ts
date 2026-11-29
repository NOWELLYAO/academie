import type { Eleve, SubjectKey } from "../models/types";
import { matieresDuNiveau } from "../data/subjects";
import { clamp } from "../utils/random";

/**
 * Leviers concrets sur un élève.
 *
 * Les notes sont générées à partir de `eleve.competences[matiere]` et de
 * `eleve.potentiel.volatilite` (voir potential.ts). Toute action de jeu qui
 * doit avoir un effet réel sur les résultats passe donc par ces fonctions,
 * et non par `competences.progression`, qui est un indicateur recalculé.
 */

export interface Changement {
  label: string;
  avant: number;
  apres: number;
  unite?: string;
}

const NOMS_MATIERES: Record<SubjectKey, string> = {
  mathematiques: "Maths",
  physique: "Physique",
  svt: "SVT",
  francais: "Français",
  anglais: "Anglais",
  informatique: "Informatique",
  philosophie: "Philosophie",
};

const arrondi = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** Fait évoluer les compétences des matières du niveau de l'élève. */
export function ajusterMatieres(
  eleve: Eleve,
  mode: "faibles" | "fortes" | "toutes",
  nombre: number,
  delta: number
): Changement[] {
  const matieres = matieresDuNiveau(eleve.niveau).map((m) => m.key);
  const triees = [...matieres].sort(
    (a, b) => (eleve.competences[a] ?? 10) - (eleve.competences[b] ?? 10)
  );
  const cibles =
    mode === "toutes" ? triees : mode === "faibles" ? triees.slice(0, nombre) : triees.slice(-nombre);
  return cibles.map((m) => {
    const avant = eleve.competences[m] ?? 10;
    const apres = clamp(arrondi(avant + delta), 2, 20);
    eleve.competences[m] = apres;
    return { label: NOMS_MATIERES[m], avant: arrondi(avant, 1), apres: arrondi(apres, 1), unite: "/20" };
  });
}

/** Modifie une valeur numérique bornée et renvoie le changement correspondant. */
export function ajuster<T extends object>(
  objet: T,
  cle: keyof T,
  delta: number,
  label: string,
  min = 0,
  max = 100
): Changement {
  const avant = Number(objet[cle] ?? 0);
  const apres = clamp(arrondi(avant + delta), min, max);
  (objet as Record<keyof T, number>)[cle] = apres;
  return { label, avant: arrondi(avant, 1), apres: arrondi(apres, 1) };
}

/** Stabilité (inverse de la volatilité, exprimée sur 100 pour être lisible). */
export function ajusterStabilite(eleve: Eleve, deltaStabilite: number): Changement {
  const avant = eleve.potentiel.volatilite;
  const apres = clamp(arrondi(avant - deltaStabilite / 100, 3), 0, 1);
  eleve.potentiel.volatilite = apres;
  return { label: "Stabilité", avant: Math.round((1 - avant) * 100), apres: Math.round((1 - apres) * 100) };
}
