export function PageSkeleton() {
  return (
    <div className="space-y-7" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <div className="h-3 w-32 rounded bg-line" />
        <div className="h-9 w-72 max-w-full rounded bg-line" />
        <div className="h-3 w-56 max-w-full rounded bg-line" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-32 rounded-[18px] border border-line bg-surface/80" />
        ))}
      </div>
      <div className="h-64 rounded-[20px] border border-line bg-surface/80" />
    </div>
  );
}
