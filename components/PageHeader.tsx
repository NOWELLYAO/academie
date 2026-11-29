export default function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
}) {
  return (
    <header className="mb-8">
      {eyebrow && <p className="text-sm text-slate mb-1">{eyebrow}</p>}
      <h1 className="font-display text-3xl md:text-4xl text-ink tracking-tight">{title}</h1>
      {description && <p className="text-sm text-slate mt-2 max-w-[68ch]">{description}</p>}
    </header>
  );
}
