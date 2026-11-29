"use client";
import { useSauvegardeChargee } from "@/lib/store/useAcademyStore";

/** Attend que la partie sauvegardée soit rechargée avant d'afficher la page. */
export default function ChargementSauvegarde({ children }: { children: React.ReactNode }) {
  const pret = useSauvegardeChargee();
  if (!pret) return <div className="page text-sm text-slate" role="status">Chargement de ta partie…</div>;
  return <>{children}</>;
}
