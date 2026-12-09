import { useEffect, useState } from 'react'
import { ArrowRight, LoaderCircle, MapPin, Phone, Search, UsersRound, X } from 'lucide-react'
import { fetchCustomerHistory, fetchCustomers } from '../api/client'
import { formatDisplayDate, formatPeso } from '../utils/formatters'

export default function SukiTrackerModal({ isOpen, onClose, onStartOrderForCustomer }) {
  const [search, setSearch] = useState('')
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [history, setHistory] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    if (!isOpen) return undefined
    let active = true
    setLoading(true)
    setError('')
    const timer = setTimeout(() => {
      fetchCustomers(search)
        .then((result) => {
          if (active) setCustomers([...result].sort((a, b) => Number(b.orders_count ?? 0) - Number(a.orders_count ?? 0) || a.name.localeCompare(b.name)))
        })
        .catch(() => { if (active) setError('Could not load customers. Please try again.') })
        .finally(() => { if (active) setLoading(false) })
    }, search ? 300 : 0)

    return () => { active = false; clearTimeout(timer) }
  }, [isOpen, search])

  const openHistory = async (customer) => {
    setSelectedCustomer(customer)
    setHistory(null)
    setHistoryLoading(true)
    try {
      const result = await fetchCustomerHistory(customer.id)
      setHistory(result)
    } catch {
      setError('Could not load this customer’s order history.')
    } finally {
      setHistoryLoading(false)
    }
  }

  const startOrder = (customer) => {
    onClose()
    onStartOrderForCustomer(customer)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="suki-title" className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-stone-50 shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800"><UsersRound size={20} /></span>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-red-700">Customer relationships</p><h2 id="suki-title" className="mt-1 text-xl font-bold text-stone-900">Repeat Customers (Suki)</h2></div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close repeat customers" className="grid size-10 place-items-center rounded-xl text-stone-500 hover:bg-stone-100"><X size={20} /></button>
        </header>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
          <div className="min-h-0 overflow-y-auto border-b border-stone-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
            <div className="relative mb-4">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by customer name or CP no." className="w-full rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100" />
            </div>
            {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
            {loading ? <div className="grid min-h-40 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div> : customers.length === 0 ? (
              <p className="rounded-xl bg-white px-4 py-8 text-center text-sm text-slate-500">No saved customers found.</p>
            ) : (
              <div className="space-y-2">
                {customers.map((customer) => {
                  const count = Number(customer.orders_count ?? 0)
                  const selected = selectedCustomer?.id === customer.id
                  return (
                      <article key={customer.id} className={`rounded-2xl border p-4 transition ${selected ? 'border-red-300 bg-red-50/40' : 'border-stone-200/90 bg-white hover:border-stone-300'}`}>
                      <button type="button" onClick={() => openHistory(customer)} className="block w-full text-left">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0"><p className="truncate font-bold text-slate-900">{customer.name}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Phone size={12} />{customer.cp_no}</p>{customer.default_location && <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500"><MapPin size={12} className="mt-0.5 shrink-0" /><span className="truncate">{customer.default_location}</span></p>}</div>
                          <div className="text-right"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${count >= 2 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>Ordered {count}x</span><p className="mt-2 text-xs font-semibold text-slate-700">{formatPeso(customer.total_spent || 0)}</p></div>
                        </div>
                      </button>
                      <button type="button" onClick={() => startOrder(customer)} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700">New Order for Suki <ArrowRight size={13} /></button>
                    </article>
                  )
                })}
              </div>
            )}
          </div>

          <aside className="min-h-0 overflow-y-auto p-4 sm:p-6">
            {!selectedCustomer ? (
              <div className="grid min-h-48 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white/70 p-6 text-center text-sm text-stone-500">Select a customer to view their complete order history.</div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-wide text-red-700">Order history</p><h3 className="mt-1 text-lg font-bold text-stone-900">{selectedCustomer.name}</h3><p className="mt-1 text-xs text-stone-500">{history?.orders?.length ?? selectedCustomer.orders_count ?? 0} orders on record</p></div>
                  <button type="button" onClick={() => startOrder(selectedCustomer)} className="rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">New order</button>
                </div>
                {historyLoading ? <div className="grid min-h-40 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div> : (
                  <div className="space-y-3">
                    {(history?.orders ?? []).length === 0 ? <p className="rounded-xl bg-white p-4 text-sm text-slate-500">No order history available.</p> : history.orders.map((order) => (
                      <article key={order.id} className="rounded-2xl border border-stone-200/90 bg-white p-4">
                        <div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-stone-900">{formatDisplayDate(order.order_date)}</p><span className="mt-1 inline-flex rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">{order.status}</span></div><p className="text-sm font-bold tabular-nums text-emerald-700">{formatPeso(order.grand_total)}</p></div>
                        <ul className="mt-3 space-y-1 text-xs text-stone-600">{(order.items ?? []).map((item) => <li key={item.id}>{item.quantity}x {item.item_name}{item.variant ? ` · ${item.variant}` : ''}</li>)}</ul>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      </section>
    </div>
  )
}
