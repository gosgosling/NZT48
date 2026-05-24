export function PageLoader() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Загрузка">
      <div className="h-8 w-48 rounded-lg bg-muted" />
      <div className="h-4 w-72 rounded bg-muted/70" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="h-52 rounded-xl bg-muted/60 lg:col-span-1" />
        <div className="h-52 rounded-xl bg-muted/60 lg:col-span-2" />
      </div>
      <div className="h-64 rounded-xl bg-muted/40" />
    </div>
  );
}
