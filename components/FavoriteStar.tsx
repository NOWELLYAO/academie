"use client";

import { useAcademyStore } from "@/lib/store/useAcademyStore";

export default function FavoriteStar({
  matricule,
  size = "text-lg",
}: {
  matricule: string;
  size?: string;
}) {
  const favoris = useAcademyStore((s) => s.session?.favoris ?? []);
  const toggleFavori = useAcademyStore((s) => s.toggleFavori);
  const estFavori = favoris.includes(matricule);

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavori(matricule);
      }}
      title={estFavori ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-pressed={estFavori}
      className={`${size} leading-none p-1 -m-1 rounded ${
        estFavori ? "text-[var(--gold)]" : "text-slate/60 hover:text-[var(--gold)]"
      } transition-colors`}
    >
      {estFavori ? "★" : "☆"}
    </button>
  );
}
