/**
 * Plan du site : une entrée de menu par rubrique, et des onglets pour les
 * pages d'une même rubrique. Les adresses historiques restent valides.
 */
export interface Rubrique {
  id: string;
  label: string;
  icon: string;
  href: string;
  section: "jouer" | "academie" | "comprendre" | "avenir";
  onglets?: { href: string; label: string }[];
}

export const RUBRIQUES: Rubrique[] = [
  { id: "dashboard", label: "Tableau de bord", icon: "🏠", href: "/dashboard", section: "jouer" },
  { id: "eleves", label: "Élèves", icon: "👥", href: "/eleves", section: "jouer", onglets: [
    { href: "/eleves", label: "Tous les élèves" },
    { href: "/favoris", label: "Favoris" },
  ] },
  { id: "classes", label: "Classes", icon: "🏫", href: "/classes", section: "academie" },
  { id: "notes", label: "Notes & bulletins", icon: "📝", href: "/notes", section: "academie", onglets: [
    { href: "/notes", label: "Saisie des notes" },
    { href: "/notes-par-niveau", label: "Par niveau" },
    { href: "/bulletin", label: "Bulletins" },
  ] },
  { id: "examens", label: "Examens & concours", icon: "🏆", href: "/examens", section: "academie", onglets: [
    { href: "/examens", label: "Examens" },
    { href: "/resultats", label: "Résultats" },
    { href: "/concours", label: "Concours" },
  ] },
  { id: "orientation", label: "Orientation", icon: "🧭", href: "/orientation", section: "academie" },
  { id: "analyse", label: "Statistiques", icon: "📊", href: "/statistiques", section: "comprendre", onglets: [
    { href: "/statistiques", label: "Vue d'ensemble" },
    { href: "/evolution", label: "Évolution" },
    { href: "/classements", label: "Classements" },
    { href: "/comparateur", label: "Comparateur" },
    { href: "/eleves-a-suivre", label: "À suivre" },
  ] },
  { id: "honneurs", label: "Palmarès", icon: "🏛️", href: "/hall-of-fame", section: "comprendre", onglets: [
    { href: "/hall-of-fame", label: "Hall of Fame" },
    { href: "/tableau-honneur", label: "Tableau d'honneur" },
    { href: "/promotions", label: "Promotions" },
  ] },
  { id: "monde", label: "Monde & héritage", icon: "🌍", href: "/monde-vivant", section: "avenir", onglets: [
    { href: "/monde-vivant", label: "Monde vivant" },
    { href: "/destinees", label: "Destinées" },
    { href: "/heritage", label: "Héritage" },
    { href: "/civilisation", label: "Civilisation" },
  ] },
  { id: "carrieres", label: "Carrières & finances", icon: "💼", href: "/carrieres", section: "avenir", onglets: [
    { href: "/carrieres", label: "Carrières" },
    { href: "/finances", label: "Finances" },
  ] },
];

export const SECTIONS: { id: Rubrique["section"]; label: string }[] = [
  { id: "jouer", label: "Promotion" },
  { id: "academie", label: "Vie scolaire" },
  { id: "comprendre", label: "Comprendre" },
  { id: "avenir", label: "Après l'Académie" },
];

/** Une page appartient à une rubrique si son chemin commence par l'un de ses onglets. */
export function rubriqueActive(path: string): Rubrique | undefined {
  const correspond = (href: string) => path === href || path.startsWith(href + "/");
  return RUBRIQUES.find((r) => correspond(r.href) || r.onglets?.some((o) => correspond(o.href)));
}
