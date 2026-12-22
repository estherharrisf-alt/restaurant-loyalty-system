/**
 * Star distribution: one series, so one colour and no legend. Each bar carries its count
 * at the tip, and the row label names it, so nothing depends on colour. The chart colour
 * (--chart) passed the palette validator on both theme surfaces.
 */
export function RatingBars({ counts }: { counts: Record<number, number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...Object.values(counts))
  return (
    <figure className="flex flex-col gap-2.5 px-[18px] py-4">
      <figcaption className="sr-only">Ratings by number of stars</figcaption>
      {[5, 4, 3, 2, 1].map((stars) => {
        const n = counts[stars] ?? 0
        const share = total === 0 ? 0 : Math.round((n / total) * 100)
        return (
          <div
            key={stars}
            className="grid grid-cols-[56px_1fr] items-center gap-3"
            title={`${stars} stars: ${n} rating${n === 1 ? '' : 's'} (${share}%)`}
          >
            <span className="text-muted text-[13px]">
              {stars} star{stars === 1 ? '' : 's'}
            </span>
            <div className="flex items-center gap-2">
              <span
                className="bg-chart h-2.5 rounded-r-[4px]"
                style={{ width: `${(n / max) * 85}%`, minWidth: n > 0 ? 4 : 0 }}
                aria-hidden="true"
              />
              <span className="text-ink text-[13px] font-medium tabular-nums">{n}</span>
            </div>
          </div>
        )
      })}
    </figure>
  )
}
