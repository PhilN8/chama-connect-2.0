export function DashboardPlaceholder({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="w-full px-2 py-8 sm:px-4 sm:py-12">
      <section className="rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50 to-teal-50 p-6 sm:p-8 dark:border-emerald-900/30 dark:from-emerald-950/20 dark:to-teal-950/20">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-base text-emerald-700 sm:text-lg dark:text-emerald-300">
          {description}
        </p>
      </section>
    </div>
  )
}
