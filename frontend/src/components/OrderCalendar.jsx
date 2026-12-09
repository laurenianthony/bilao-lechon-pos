import { ChevronLeft, ChevronRight, Plus, Star } from 'lucide-react'
import { formatPeso } from '../utils/formatters'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const dateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function shiftMonth(month, amount) {
  const [year, monthIndex] = month.split('-').map(Number)
  const date = new Date(year, monthIndex - 1 + amount, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export default function OrderCalendar({ currentMonth, onChangeMonth, selectedDate, onSelectDate, orders = [], onQuickNewOrder }) {
  const [year, monthNumber] = currentMonth.split('-').map(Number)
  const monthIndex = monthNumber - 1
  const firstWeekday = new Date(year, monthIndex, 1).getDay()
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const today = dateString(new Date())
  const label = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, monthIndex, 1))
  const days = Array.from({ length: dayCount }, (_, i) => i + 1)

  const goToday = () => {
    onChangeMonth(today.slice(0, 7))
    onSelectDate(today)
  }

  return (
    <section aria-label="Order calendar" className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-4 sm:px-5">
        <h2 className="text-lg font-bold tracking-tight text-stone-900">{label}</h2>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous month" onClick={() => onChangeMonth(shiftMonth(currentMonth, -1))} className="grid size-9 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"><ChevronLeft size={18} /></button>
          <button type="button" onClick={goToday} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Today</button>
          <button type="button" aria-label="Next month" onClick={() => onChangeMonth(shiftMonth(currentMonth, 1))} className="grid size-9 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"><ChevronRight size={18} /></button>
        </div>
      </header>

      <div className="grid grid-cols-7 border-b border-stone-100 bg-stone-50/80">
        {weekdays.map((day) => <div key={day} className="py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-stone-500 sm:text-xs">{day}</div>)}
      </div>

      <div className="grid grid-cols-7">
        {Array.from({ length: firstWeekday }, (_, index) => <div key={`blank-${index}`} aria-hidden="true" className="min-h-[112px] border-b border-r border-stone-100 bg-stone-50/30" />)}
        {days.map((day) => {
          const date = `${currentMonth}-${String(day).padStart(2, '0')}`
          const active = orders.filter((order) => order.order_date === date && order.status !== 'Cancelled')
          const total = active.reduce((sum, order) => sum + Number(order.grand_total ?? 0), 0)
          const isToday = date === today
          const isSelected = date === selectedDate
          return (
            <div
              key={date}
              role="button"
              tabIndex={0}
              aria-label={`${date}, ${active.length} active orders`}
              aria-pressed={isSelected}
              onClick={() => onSelectDate(date)}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectDate(date) } }}
              className={`group relative flex min-h-[112px] cursor-pointer flex-col border-b border-r border-stone-100 p-1.5 text-left transition-colors sm:p-2.5 ${isSelected ? 'z-10 bg-red-50/30 ring-2 ring-inset ring-red-500' : 'hover:bg-stone-50'}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`relative grid size-7 place-items-center rounded-full text-xs font-semibold tabular-nums ${isSelected ? 'bg-red-600 text-white' : isToday ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'text-stone-700'}`}>
                  {day}{isToday && !isSelected && <i className="absolute -bottom-1 size-1 rounded-full bg-red-500" />}
                </span>
                <div className="flex items-center gap-1">
                  {active.length > 0 && <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-stone-600 sm:text-[10px]">{active.length}<span className="hidden sm:inline"> {active.length === 1 ? 'order' : 'orders'}</span></span>}
                  <button type="button" aria-label={`Add order on ${date}`} onClick={(event) => { event.stopPropagation(); onQuickNewOrder(date) }} className="grid size-6 place-items-center rounded-full text-stone-400 opacity-100 transition hover:bg-red-600 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"><Plus size={15} /></button>
                </div>
              </div>

              <div className="mt-2 space-y-1 overflow-hidden">
                {active.slice(0, 2).map((order) => <div key={order.id} className="flex min-w-0 items-center gap-1 rounded-lg bg-stone-100/80 px-1.5 py-1 text-[9px] font-medium text-stone-700 sm:text-[11px]">
                  {Number(order.customer?.orders_count ?? 0) > 1 && <Star size={10} className="shrink-0 fill-amber-400 text-amber-500" aria-label="Repeat customer" />}
                  <span className="truncate">{order.customer_name}</span>
                </div>)}
                {active.length > 2 && <p className="px-1 text-[9px] font-semibold text-stone-500 sm:text-[10px]">+{active.length - 2} more</p>}
              </div>
              {total > 0 && <p className="mt-auto truncate pt-1 text-[9px] font-bold tabular-nums text-emerald-700 sm:text-[11px]">{formatPeso(total)}</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}
