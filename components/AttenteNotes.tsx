"use client";
import Link from "next/link";
import { useAcademyStore } from "@/lib/store/useAcademyStore";

/**
 * Tant qu'aucun trimestre n'a été simulé, il n'y a ni note ni moyenne :
 * les pages d'analyse affichent un message au lieu de chiffres à zéro.
 */
export default function AttenteNotes({ children }: { children: React.ReactNode }) {
  const session = useAcademyStore((s) => s.session);
  const aDesNotes = !session || Object.values(session.eleves).some((e) => e.moyennes.length > 0);
  if (aDesNotes) return <>{children}</>;
  return (
    <div className="px-5 md:px-10 py-8">
      <div className="card p-8 max-w-xl">
        <h1 className="font-display text-2xl">Pas encore de notes</h1>
        <p className="text-sm text-slate mt-2">
          Tout est à zéro tant que le premier trimestre n&apos;a pas été simulé. Lance-le depuis le tableau de bord.
        </p>
        <Link href="/dashboard" className="btn-primary mt-5">Aller au tableau de bord</Link>
      </div>
    </div>
  );
}
