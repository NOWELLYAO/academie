import type { Eleve, GameActionId, GameActionLog, GameState, Session } from "../models/types";
import { assurerDirector } from "./directeur";
import { ajuster, ajusterMatieres, ajusterStabilite, Changement } from "./leviers";
import { clamp, mulberry32 } from "../utils/random";
import { matieresDuNiveau } from "../data/subjects";

/* -------------------------------------------------------------------------- */
/*  Chapitres : l'unique fil d'objectifs du jeu                               */
/* -------------------------------------------------------------------------- */

type ObjectifDef = readonly [id: string, titre: string, description: string, cible: number, reward: number];

const CHAPITRES: readonly { n: number; titre: string; objectifs: readonly ObjectifDef[] }[] = [
  { n: 1, titre: "La première étincelle", objectifs: [
    ["observe", "Connaître sa promotion", "Observer 5 élèves pour révéler leur potentiel.", 5, 1000],
    ["talent", "Détecter une étoile", "Protéger 1 élève.", 1, 1000],
  ] },
  { n: 2, titre: "Le déclic", objectifs: [
    ["coach", "Faire progresser un talent", "Réaliser 2 séances de coaching.", 2, 1500],
    ["score", "Dépasser 1 000 points", "Construire une dynamique positive.", 1000, 1500],
  ] },
  { n: 3, titre: "La culture d'excellence", objectifs: [
    ["excellent", "Créer 10 excellents", "Avoir 10 élèves à 15/20 ou plus.", 10, 2500],
    ["defi", "Oser le défi", "Lancer 3 défis.", 3, 2000],
  ] },
  { n: 4, titre: "Les talents cachés", objectifs: [
    ["protect", "Former un réseau", "Protéger 5 élèves.", 5, 3000],
    ["project", "Faire naître une idée", "Lancer 2 projets étudiants.", 2, 2500],
  ] },
  { n: 5, titre: "Le premier sommet", objectifs: [
    ["reputation", "Devenir une référence", "Atteindre 65/100 de réputation.", 65, 4000],
    ["actions", "Jouer intelligemment", "Réaliser 15 actions au total.", 15, 3000],
  ] },
  { n: 6, titre: "Le monde change", objectifs: [
    ["crisis", "Traverser un choc", "Vivre un boom ou une récession mondiale.", 1, 5000],
    ["adapt", "S'adapter", "Accorder 2 bourses de rupture.", 2, 3500],
  ] },
  { n: 7, titre: "Les bâtisseurs", objectifs: [
    ["project5", "Pépinière de projets", "Lancer 5 projets étudiants.", 5, 6000],
    ["leader", "Faire émerger un leader", "Avoir un élève à 80+ en leadership.", 80, 5000],
  ] },
  { n: 8, titre: "Le réseau", objectifs: [
    ["mentor", "Construire des passerelles", "Avoir 5 élèves sous mentorat.", 5, 7000],
    ["international", "Ouvrir les portes", "Atteindre 70/100 d'ouverture internationale.", 70, 6000],
  ] },
  { n: 9, titre: "La grande épreuve", objectifs: [
    ["contest", "Marquer les esprits", "Présenter 3 élèves en concours.", 3, 8000],
    ["success", "Maintenir l'excellence", "Atteindre 90 % de réussite.", 90, 7000],
  ] },
  { n: 10, titre: "Le rayonnement", objectifs: [
    ["reputation80", "Rayonner", "Atteindre 80/100 de réputation.", 80, 10000],
    ["score5000", "Devenir légendaire", "Atteindre 5 000 points.", 5000, 10000],
  ] },
  { n: 11, titre: "L'héritage", objectifs: [
    ["legacy", "Laisser une trace", "Voir 10 anciens élèves entrer dans la vie active.", 10, 12000],
    ["world", "Tenir la distance", "Jouer sur 3 années scolaires différentes.", 3, 10000],
  ] },
  { n: 12, titre: "La légende", objectifs: [
    ["hall", "Une génération historique", "Atteindre 90/100 de réputation.", 90, 25000],
    ["master", "Maîtriser les destins", "Atteindre 10 000 points.", 10000, 25000],
  ] },
];

export const NOMBRE_CHAPITRES = CHAPITRES.length;
/** Conversion des récompenses : 1 point de récompense = 1 000 FCFA de budget. */
export const FCFA_PAR_POINT_RECOMPENSE = 1000;

export function titreObjectif(id: string): string {
  for (const c of CHAPITRES) for (const o of c.objectifs) if (o[0] === id) return o[1];
  return id;
}

function chapitre(n: number) {
  return CHAPITRES[Math.max(0, Math.min(CHAPITRES.length - 1, n - 1))];
}

function objectifsDuChapitre(n: number) {
  return chapitre(n).objectifs.map(([id, titre, description, cible, reward]) => ({
    id, chapitre: n, titre, description, cible, progression: 0, reward, complete: false,
  }));
}

/* -------------------------------------------------------------------------- */
/*  Actions                                                                   */
/* -------------------------------------------------------------------------- */

export interface DefinitionAction {
  id: GameActionId;
  icon: string;
  titre: string;
  description: string;
  cout: number; // FCFA
  chapitre: number; // chapitre de déblocage
}

export const ACTIONS: DefinitionAction[] = [
  { id: "observer", icon: "🔎", titre: "Observer", description: "Révèle le potentiel caché et le caractère de l'élève.", cout: 0, chapitre: 1 },
  { id: "coacher", icon: "🧠", titre: "Coacher", description: "Renforce ses deux matières les plus faibles et sa régularité.", cout: 0, chapitre: 1 },
  { id: "defi", icon: "⚡", titre: "Lancer un défi", description: "Gros gain dans ses points forts… ou un revers s'il craque.", cout: 0, chapitre: 1 },
  { id: "bourse", icon: "💰", titre: "Bourse de rupture", description: "Lève une contrainte financière : assiduité et résilience.", cout: 1_000_000, chapitre: 2 },
  { id: "projet", icon: "🚀", titre: "Projet étudiant", description: "Développe créativité, leadership et informatique.", cout: 500_000, chapitre: 2 },
  { id: "concours", icon: "🏆", titre: "Présenter en concours", description: "Expose l'élève : réputation de l'Académie s'il est solide.", cout: 0, chapitre: 3 },
];

export function actionsDebloquees(g: GameState): GameActionId[] {
  return ACTIONS.filter((a) => a.chapitre <= g.chapter).map((a) => a.id);
}

/* -------------------------------------------------------------------------- */
/*  État                                                                      */
/* -------------------------------------------------------------------------- */

export function creerGameState(): GameState {
  return {
    actionPoints: 3, maxActionPoints: 3, actionsUsed: 0, combo: 0, score: 0,
    chapter: 1, chapterTitle: chapitre(1).titre,
    objectives: objectifsDuChapitre(1),
    completedObjectives: [], actionLog: [], unlocked: ["observer", "coacher", "defi"], streak: 0,
    observes: [], ciblesEtape: {},
  };
}

export function assurerJeu(session: Session): GameState {
  if (!session.jeu) session.jeu = creerGameState();
  const g = session.jeu;
  g.maxActionPoints = session.modeJeu === "ironman" ? 2 : 3;
  g.actionPoints = Math.min(g.actionPoints, g.maxActionPoints);
  g.observes ??= [];
  g.ciblesEtape ??= {};
  // Les anciennes sauvegardes n'avaient jamais « projet » débloqué : on recalcule.
  g.unlocked = Array.from(new Set([...g.unlocked, ...actionsDebloquees(g)]));
  return g;
}

const ACTIFS = ["actif", "redoublant", "universite"];
export function elevesActifs(session: Session) {
  return Object.values(session.eleves).filter((e) => ACTIFS.includes(e.statut));
}
/**
 * Moyenne générale du dernier trimestre. Avant le premier bulletin, on
 * estime le niveau à partir des compétences de l'élève dans ses matières,
 * pour que le joueur puisse choisir dès le premier tour.
 */
export const moyenne = (e: Eleve): number => {
  const m = e.moyennes.at(-1)?.moyenneGenerale;
  if (m !== undefined) return m;
  const mats = matieresDuNiveau(e.niveau);
  if (!mats.length) return 0;
  return Math.round((mats.reduce((t, x) => t + (e.competences[x.key] ?? 10), 0) / mats.length) * 100) / 100;
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Probabilité de réussite d'un défi pour un élève (0-1). */
export function chanceDefi(session: Session, matricule: string): number {
  const d = assurerDirector(session);
  const e = session.eleves[matricule];
  const p = d.psychologie[matricule];
  if (!e || !p) return 0.5;
  const base = 0.3 + p.gestionStress * 0.003 + p.resilience * 0.002 + moyenne(e) * 0.01;
  return clamp(base, 0.25, 0.9);
}

/**
 * Élèves mis en avant à chaque étape : les meilleurs, les plus fragiles, et
 * quelques profils « discrets » tirés au hasard dans le ventre mou (c'est là
 * que se cachent souvent les potentiels inexploités).
 */
export function elevesALaUne(session: Session) {
  const actifs = elevesActifs(session).sort((a, b) => moyenne(b) - moyenne(a));
  const talents = actifs.slice(0, 3);
  const fragiles = actifs.filter((e) => moyenne(e) > 0 && moyenne(e) < 10).slice(-3).reverse();
  const deja = new Set([...talents, ...fragiles].map((e) => e.matricule));
  const milieu = actifs.filter((e) => !deja.has(e.matricule) && moyenne(e) >= 9 && moyenne(e) < 14);
  const r = mulberry32(hash(`${session.seed}:${session.anneeCourante.libelle}:${session.anneeCourante.etapeCourante}:une`));
  const discrets: Eleve[] = [];
  const pool = [...milieu];
  while (discrets.length < 3 && pool.length) discrets.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return { talents, fragiles, discrets };
}

/* -------------------------------------------------------------------------- */
/*  Exécution d'une action                                                    */
/* -------------------------------------------------------------------------- */

export interface ResultatAction {
  ok: boolean;
  message: string;
  changements?: Changement[];
  reussite?: boolean;
  points?: number;
}

export function executerAction(session: Session, action: GameActionId, matricule?: string): ResultatAction {
  const g = assurerJeu(session);
  const d = assurerDirector(session);
  const def = ACTIONS.find((a) => a.id === action);
  if (!def) return { ok: false, message: "Action inconnue." };
  if (!actionsDebloquees(g).includes(action)) return { ok: false, message: `Action débloquée au chapitre ${def.chapitre}.` };
  if (g.actionPoints <= 0) return { ok: false, message: "Plus de points d'action : termine le tour pour continuer." };
  if (d.budget < def.cout) return { ok: false, message: "Budget insuffisant." };

  const e = matricule ? session.eleves[matricule] : undefined;
  if (!e) return { ok: false, message: "Choisis d'abord un élève." };
  const p = d.psychologie[e.matricule];
  const nom = `${e.prenom} ${e.nom}`;

  // Rendements décroissants : la 2e action sur le même élève dans la même étape vaut moitié moins.
  const dejaCible = g.ciblesEtape![e.matricule] ?? 0;
  const k = dejaCible === 0 ? 1 : dejaCible === 1 ? 0.5 : 0.25;

  const ch: Changement[] = [];
  let titre = def.titre;
  let effet = "";
  let points = 0;
  let reussite: boolean | undefined;

  switch (action) {
    case "observer": {
      if (g.observes!.includes(e.matricule)) return { ok: false, message: `${e.prenom} a déjà été observé(e).` };
      g.observes!.push(e.matricule);
      titre = "Observation";
      effet = `Le potentiel caché de ${nom} est désormais visible dans sa fiche.`;
      points = 40;
      break;
    }
    case "coacher": {
      ch.push(...ajusterMatieres(e, "faibles", 2, 1.3 * k));
      ch.push(ajusterStabilite(e, 4 * k));
      ch.push(ajuster(e, "assiduite", 4 * k, "Assiduité"));
      if (p) ch.push(ajuster(p, "discipline", 3 * k, "Discipline"));
      titre = "Coaching individuel";
      effet = `${e.prenom} consolide ses points faibles.`;
      points = Math.round(90 * k);
      break;
    }
    case "defi": {
      const chance = chanceDefi(session, e.matricule);
      const r = mulberry32(hash(`${session.seed}:${g.actionLog.length}:${e.matricule}:defi`));
      reussite = r() < chance;
      if (reussite) {
        ch.push(...ajusterMatieres(e, "fortes", 2, 1.8 * k));
        if (p) ch.push(ajuster(p, "ambition", 4 * k, "Ambition"));
        effet = `${e.prenom} relève le défi et franchit un cap !`;
        points = Math.round(160 * k);
      } else {
        ch.push(...ajusterMatieres(e, "fortes", 1, -0.8));
        if (p) ch.push(ajuster(p, "gestionStress", -5, "Gestion du stress"));
        ch.push(ajusterStabilite(e, -3));
        effet = `${e.prenom} craque sous la pression. Le revers est réel, mais formateur.`;
        points = 30;
      }
      titre = reussite ? "Défi réussi" : "Défi manqué";
      break;
    }
    case "bourse": {
      d.budget -= def.cout;
      ch.push(ajuster(e, "solde", 350_000, "Solde (FCFA)", -1e12, 1e12));
      ch.push(ajuster(e, "assiduite", 6 * k, "Assiduité"));
      if (p) ch.push(ajuster(p, "resilience", 6 * k, "Résilience"));
      e.boursier = true;
      effet = `Une aide financière libère ${e.prenom} d'une contrainte extérieure.`;
      points = Math.round(150 * k);
      break;
    }
    case "projet": {
      d.budget -= def.cout;
      if (p) {
        ch.push(ajuster(p, "creativite", 6 * k, "Créativité"));
        ch.push(ajuster(p, "leadership", 4 * k, "Leadership"));
      }
      if (e.competences.informatique !== undefined) {
        const avant = e.competences.informatique;
        e.competences.informatique = clamp(avant + 0.6 * k, 2, 20);
        ch.push({ label: "Informatique", avant: Math.round(avant * 10) / 10, apres: Math.round(e.competences.informatique * 10) / 10, unite: "/20" });
      }
      effet = `${e.prenom} transforme une idée en prototype.`;
      points = Math.round(180 * k);
      break;
    }
    case "concours": {
      const solide = moyenne(e) >= 14;
      reussite = solide;
      const rel = d.relations[e.matricule];
      if (rel) ch.push(ajuster(rel, "score", 5, "Réseau"));
      if (solide) ch.push(ajuster(d, "reputAcademie", 2, "Réputation Académie"));
      else if (p) ch.push(ajuster(p, "resilience", 3, "Résilience"));
      titre = solide ? "Concours : podium" : "Concours : expérience";
      effet = solide
        ? `${e.prenom} brille et fait rayonner l'Académie.`
        : `${e.prenom} n'était pas encore prêt(e) (moins de 14/20), mais gagne en expérience.`;
      points = solide ? 200 : 60;
      break;
    }
  }

  g.ciblesEtape![e.matricule] = dejaCible + 1;
  g.actionPoints--;
  g.actionsUsed++;
  g.combo++;
  g.streak++;
  const bonusCombo = Math.min(g.combo, 5) * 10;
  g.score += points + bonusCombo;
  d.score += Math.round(points / 10);

  const log: GameActionLog = {
    id: `${session.anneeCourante.libelle}-${session.anneeCourante.etapeCourante}-${g.actionLog.length}`,
    annee: session.anneeCourante.libelle,
    etape: session.anneeCourante.etapeCourante,
    action, titre, cible: e.matricule, effet, score: points + bonusCombo,
    changements: ch, reussite,
  };
  g.actionLog.unshift(log);
  g.actionLog = g.actionLog.slice(0, 300);
  actualiserObjectifs(session);
  return { ok: true, message: effet, changements: ch, reussite, points: points + bonusCombo };
}

export function nouvelleEtapeJeu(session: Session) {
  const g = assurerJeu(session);
  g.actionPoints = g.maxActionPoints;
  g.actionsUsed = 0;
  g.combo = 0;
  g.streak = 0;
  g.ciblesEtape = {};
  actualiserObjectifs(session);
}

/* -------------------------------------------------------------------------- */
/*  Objectifs                                                                 */
/* -------------------------------------------------------------------------- */

export function actualiserObjectifs(session: Session): string[] {
  const g = assurerJeu(session);
  const d = assurerDirector(session);
  const actifs = elevesActifs(session);
  const compte = (a: GameActionId) => g.actionLog.filter((x) => x.action === a).length;
  const completes: string[] = [];

  const valeur: Record<string, () => number> = {
    observe: () => g.observes!.length,
    talent: () => d.protectedStudents.length,
    protect: () => d.protectedStudents.length,
    coach: () => compte("coacher"),
    defi: () => compte("defi"),
    project: () => compte("projet"),
    project5: () => compte("projet"),
    adapt: () => compte("bourse"),
    contest: () => compte("concours") + (session.concours?.length ?? 0),
    actions: () => g.actionLog.length,
    score: () => g.score, score5000: () => g.score, master: () => g.score,
    excellent: () => actifs.filter((e) => moyenne(e) >= 15).length,
    reputation: () => d.reputAcademie, reputation80: () => d.reputAcademie, hall: () => d.reputAcademie,
    leader: () => Math.max(0, ...Object.values(d.psychologie).map((x) => x.leadership)),
    mentor: () => Object.values(d.relations).filter((x) => x.mentor).length,
    international: () => d.world.international,
    crisis: () => (d.world.cycle === "boom" || d.world.cycle === "recession" ? 1 : 0),
    success: () => (actifs.length ? Math.round((actifs.filter((e) => moyenne(e) >= 10).length / actifs.length) * 100) : 0),
    world: () => new Set(g.actionLog.map((x) => x.annee)).size,
    legacy: () => Object.values(session.eleves).filter((e) => e.carriere || e.statut === "retraite").length,
  };

  g.objectives.forEach((o) => {
    o.progression = Math.round(valeur[o.id]?.() ?? o.progression);
    if (!o.complete && o.progression >= o.cible) {
      o.complete = true;
      if (!g.completedObjectives.includes(o.id)) {
        g.completedObjectives.push(o.id);
        g.score += o.reward;
        d.budget += o.reward * FCFA_PAR_POINT_RECOMPENSE;
        d.reputAcademie = clamp(d.reputAcademie + 2, 0, 100);
        completes.push(o.titre);
      }
    }
  });

  if (g.objectives.length && g.objectives.every((o) => o.complete)) {
    if (g.chapter < CHAPITRES.length) {
      g.chapter++;
      g.chapterTitle = chapitre(g.chapter).titre;
      g.objectives = objectifsDuChapitre(g.chapter);
      g.unlocked = Array.from(new Set([...g.unlocked, ...actionsDebloquees(g), `chapter-${g.chapter}`]));
      const nouvelles = ACTIONS.filter((a) => a.chapitre === g.chapter).map((a) => a.titre);
      d.journal.unshift({
        id: `chapter-${g.chapter}-${session.anneeCourante.libelle}`,
        annee: session.anneeCourante.libelle,
        title: `📖 Chapitre ${g.chapter} — ${g.chapterTitle}`,
        body: nouvelles.length ? `Nouvelles actions : ${nouvelles.join(", ")}.` : "De nouveaux objectifs sont disponibles.",
        type: "story",
      });
      // Les objectifs du nouveau chapitre peuvent déjà être atteints.
      completes.push(...actualiserObjectifs(session));
    } else {
      g.victory = true;
    }
  }
  return completes;
}

/** Le potentiel caché n'est lisible qu'après une observation. */
export function estObserve(session: Session | null | undefined, matricule: string): boolean {
  return !!session?.jeu?.observes?.includes(matricule);
}
