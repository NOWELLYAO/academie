"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { rubriqueActive } from "@/lib/navigation";

/** Onglets d'une rubrique, affichés en haut des pages qui la composent. */
export default function SectionTabs() {
  const path = usePathname();
  const r = rubriqueActive(path);
  if (!r?.onglets) return null;
  const actif = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <nav aria-label={r.label} className="px-5 md:px-10 pt-5 md:pt-7">
      <div className="flex gap-1 overflow-x-auto scrollbar-thin border-b border-line">
        {r.onglets.map((o) => (
          <Link key={o.href} href={o.href} aria-current={actif(o.href) ? "page" : undefined}
            className={`tab ${actif(o.href) ? "is-active" : ""}`}>
            {o.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
