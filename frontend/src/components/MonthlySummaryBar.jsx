import { CalendarCheck2, CircleDollarSign, Repeat2, Tags } from 'lucide-react'
import { formatPeso } from '../utils/formatters'

const metrics = [
  { key: 'total_orders', label: 'Scheduled Orders', detail: 'Active orders this month', icon: CalendarCheck2, tone: 'bg-rose-50 text-red-700', value: (s) => Number(s.total_orders ?? 0).toLocaleString() },
  { key: 'gross_sales', label: 'Monthly Sales', detail: 'Excludes cancelled orders', icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-700', value: (s) => formatPeso(s.gross_sales) },
  { key: 'total_discounts', label: 'Peso Discounts Given', detail: 'Item + order discounts', icon: Tags, tone: 'bg-amber-50 text-amber-700', value: (s) => formatPeso(s.total_discounts) },
  { key: 'repeat_orders', label: 'Repeat Suki Orders', detail: 'Orders from returning customers', icon: Repeat2, tone: 'bg-orange-50 text-orange-700', value: (s) => Number(s.repeat_orders ?? 0).toLocaleString() },
]

export default function MonthlySummaryBar({ summary = {} }) {
  return (
    <section aria-label="Monthly summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ key, label, detail, icon: Icon, tone, value }) => (
        <article key={key} className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0"><p className="text-sm font-medium text-stone-500">{label}</p><p className="mt-2 truncate text-2xl font-bold tracking-tight tabular-nums text-stone-900">{value(summary)}</p></div>
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={19} aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-xs text-stone-500">{detail}</p>
        </article>
      ))}
    </section>
  )
}
