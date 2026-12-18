/** Page title only. Extra explanation lines were removed to keep pages simple. */
export function PageHeader({ title }: { eyebrow?: string; title: string; sub?: string }) {
  return (
    <div className="mb-5 sm:mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
    </div>
  );
}
