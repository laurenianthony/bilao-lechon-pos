import { useState } from 'react'
import { Clipboard, Clock3, MapPin, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import { buildMessengerSummary, formatDisplayDate, formatPeso } from '../utils/formatters'

const statusClasses = {
  Reserved: 'border-sky-200 bg-sky-50 text-sky-800',
  Preparing: 'border-amber-200 bg-amber-50 text-amber-800',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Cancelled: 'border-rose-200 bg-rose-50 text-rose-800',
}

export default function DayAgendaPanel({ selectedDate, orders = [], onNewOrder, onEditOrder, onDeleteOrder, onStatusChange }) {
  const [copiedId, setCopiedId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const activeOrders = orders.filter((order) => order.status !== 'Cancelled')
  const dayTotal = activeOrders.reduce((sum, order) => sum + Number(order.grand_total ?? 0), 0)

  const copySummary = async (order) => {
    try {
      await navigator.clipboard.writeText(buildMessengerSummary(order))
      setCopiedId(order.id)
      setTimeout(() => setCopiedId((current) => current === order.id ? null : current), 2000)
    } catch {
      window.prompt('Copy this order summary:', buildMessengerSummary(order))
    }
  }

  const changeStatus = async (order, status) => {
    setBusyId(order.id)
    try {
      await onStatusChange(order.id, status)
    } finally {
      setBusyId(null)
    }
  }

  const deleteOrder = async (order) => {
    if (!window.confirm(`Delete the order for ${order.customer_name}? This cannot be undone.`)) return
    setBusyId(order.id)
    try {
      await onDeleteOrder(order.id)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <aside className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm">
      <div className="border-b border-stone-100 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-700">Selected date</p>
            <h2 className="mt-1 text-lg font-bold text-stone-900">{formatDisplayDate(selectedDate)}</h2>
          </div>
          <button type="button" onClick={onNewOrder} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700">
            <Plus size={15} /> Add Order
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-3">
          <span className="text-sm font-medium text-stone-600">{activeOrders.length} active {activeOrders.length === 1 ? 'order' : 'orders'}</span>
          <span className="text-sm font-bold tabular-nums text-emerald-700">{formatPeso(dayTotal)}</span>
        </div>
      </div>

      <div className="max-h-[70vh] space-y-3 overflow-y-auto p-4">
        {orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 px-4 py-8 text-center">
            <p className="text-sm font-medium text-stone-700">No orders scheduled</p>
            <p className="mt-1 text-xs text-stone-500">Add an order for this date to get started.</p>
          </div>
        ) : orders.map((order) => {
          const repeatCount = Number(order.customer?.orders_count ?? 0)
          const grandTotal = Number(order.grand_total ?? 0)
          const downpayment = Math.min(grandTotal, Math.max(0, Number(order.downpayment ?? 0)))
          const balanceDue = Math.max(0, grandTotal - downpayment)

          return (
            <article key={order.id} className={`rounded-2xl border p-4 ${order.status === 'Cancelled' ? 'border-stone-200 bg-stone-50/70 opacity-75' : 'border-stone-200/90 bg-white shadow-sm'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-bold text-stone-900">{order.customer_name}</h3>
                  {repeatCount > 1 ? (
                    <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Suki · Ordered {repeatCount}x</span>
                  ) : repeatCount === 1 ? (
                    <span className="mt-1 inline-flex rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">New</span>
                  ) : null}
                </div>
                <select
                  aria-label={`Status for ${order.customer_name}`}
                  disabled={busyId === order.id}
                  value={order.status}
                  onChange={(event) => changeStatus(order, event.target.value)}
                  className={`max-w-32 rounded-full border px-2.5 py-1 text-[11px] font-bold outline-none ${statusClasses[order.status] ?? 'border-slate-200 bg-slate-50 text-slate-700'}`}
                >
                  {['Reserved', 'Preparing', 'Completed', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>

              <div className="mt-3 grid gap-1.5 text-xs text-stone-600">
                {order.delivery_time && <p className="flex items-center gap-2"><Clock3 size={13} />{order.delivery_time}</p>}
                <a href={`tel:${order.cp_no}`} className="flex items-center gap-2 hover:text-red-700"><Phone size={13} />{order.cp_no}</a>
                <p className="flex items-start gap-2"><MapPin size={13} className="mt-0.5 shrink-0" /><span>{order.location}</span></p>
              </div>

              <div className="mt-4 space-y-3 border-t border-stone-100 pt-3">
                {(order.items ?? []).map((item) => {
                  const saved = Math.max(0, Number(item.base_unit_price ?? 0) - Number(item.custom_unit_price ?? 0))
                  return (
                    <div key={item.id} className="text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold text-stone-800">{item.quantity}x {item.item_name}{item.variant && <span className="ml-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">{item.variant}</span>}</p>
                        <p className="shrink-0 font-semibold tabular-nums text-stone-800">{formatPeso(item.line_total)}</p>
                      </div>
                      {item.customized_dishes?.map((dish, index) => (
                        <p key={`${dish.original}-${index}`} className="mt-1 text-amber-800">Swapped: {dish.original} → {dish.chosen}</p>
                      ))}
                      {item.selected_addons?.length > 0 && <p className="mt-1 text-stone-500">Add-ons: {item.selected_addons.map((addon) => addon.name).join(', ')}</p>}
                      {saved > 0 && <p className="mt-1 text-emerald-700"><span className="text-slate-400 line-through">{formatPeso(item.base_unit_price)}</span> · Saved {formatPeso(saved)} / item</p>}
                      {item.notes && <p className="mt-1 italic text-stone-500">{item.notes}</p>}
                    </div>
                  )
                })}
              </div>

              <div className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs">
                {Number(order.delivery_fee) > 0 && <p className="flex justify-between text-stone-500"><span>Delivery Fee</span><span className="tabular-nums">+{formatPeso(order.delivery_fee)}</span></p>}
                {Number(order.discount_amount) > 0 && <p className="flex justify-between font-medium text-emerald-700"><span>Less Discount</span><span>-{formatPeso(order.discount_amount)}</span></p>}
                <p className="flex justify-between pt-1 text-sm font-bold text-stone-900"><span>Grand Total</span><span className="tabular-nums">{formatPeso(grandTotal)}</span></p>
                {downpayment > 0 && <p className="flex justify-between text-amber-800"><span>Downpayment</span><span className="font-semibold tabular-nums">-{formatPeso(downpayment)}</span></p>}
                <p className="flex justify-between border-t border-stone-100 pt-1.5 text-sm font-bold text-stone-900"><span>Balance Due</span><span className="tabular-nums text-red-700">{formatPeso(balanceDue)}</span></p>
              </div>

              <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
                <button type="button" onClick={() => copySummary(order)} className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-[11px] font-bold text-white transition ${copiedId === order.id ? 'bg-emerald-600' : 'bg-red-600 hover:bg-red-700'}`}>
                  <Clipboard size={14} />{copiedId === order.id ? 'Copied!' : 'Copy for Messenger'}
                </button>
                <button type="button" onClick={() => onEditOrder(order)} aria-label="Edit order" className="grid size-10 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 hover:text-red-700"><Pencil size={15} /></button>
                <button type="button" disabled={busyId === order.id} onClick={() => deleteOrder(order)} aria-label="Delete order" className="grid size-10 place-items-center rounded-xl border border-stone-200 text-stone-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"><Trash2 size={15} /></button>
              </div>
            </article>
          )
        })}
      </div>
    </aside>
  )
}