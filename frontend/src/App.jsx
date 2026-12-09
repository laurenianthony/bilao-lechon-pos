import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CheckCircle2, CircleAlert, Plus, RefreshCw, UsersRound, Utensils } from 'lucide-react'
import { createOrder, deleteOrder, fetchMenuItems, fetchMonthOrders, updateOrder, updateOrderStatus } from './api/client'
import MonthlySummaryBar from './components/MonthlySummaryBar'
import DayAgendaPanel from './components/DayAgendaPanel'
import MenuManagerModal from './components/MenuManagerModal'
import OrderFormModal from './components/OrderFormModal'
import OrderCalendar from './components/OrderCalendar'
import SukiTrackerModal from './components/SukiTrackerModal'
import { formatDisplayDate } from './utils/formatters'

const todayString = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function App() {
  const [menuItems, setMenuItems] = useState([])
  const [orders, setOrders] = useState([])
  const [summary, setSummary] = useState({ total_orders: 0, gross_sales: 0, total_discounts: 0, repeat_orders: 0 })
  const [currentMonth, setCurrentMonth] = useState(() => todayString().slice(0, 7))
  const [selectedDate, setSelectedDate] = useState(todayString)
  const [connection, setConnection] = useState('checking')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [orderModalOpen, setOrderModalOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState(null)
  const [prefillCustomer, setPrefillCustomer] = useState(null)
  const [sukiModalOpen, setSukiModalOpen] = useState(false)
  const [menuModalOpen, setMenuModalOpen] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)

    Promise.all([fetchMenuItems(), fetchMonthOrders(currentMonth)])
      .then(([menu, monthData]) => {
        if (!active) return
        setMenuItems(menu)
        setOrders(monthData.orders ?? [])
        setSummary(monthData.summary ?? { total_orders: 0, gross_sales: 0, total_discounts: 0, repeat_orders: 0 })
        setConnection('connected')
        setLoading(false)
        setError('')
      })
      .catch(() => {
        if (!active) return
        setConnection('disconnected')
        setLoading(false)
        setError('Could not reach the backend. Start the Laravel API and refresh to load calendar data.')
      })

    return () => { active = false }
  }, [currentMonth])

  const lechonCount = useMemo(() => menuItems.filter((item) => item.category === 'Lechon').length, [menuItems])
  const packageCount = menuItems.length - lechonCount
  const selectedOrders = useMemo(
    () => orders.filter((order) => order.order_date === selectedDate),
    [orders, selectedDate],
  )

  const quickNewOrder = (dateStr) => {
    setSelectedDate(dateStr)
    setEditingOrder(null)
    setPrefillCustomer(null)
    setOrderModalOpen(true)
  }

  const openNewOrder = () => {
    setEditingOrder(null)
    setPrefillCustomer(null)
    setOrderModalOpen(true)
  }

  const saveOrder = async (payload) => {
    if (editingOrder) {
      await updateOrder(editingOrder.id, payload)
    } else {
      await createOrder(payload)
    }

    await refreshMonthOrders()
  }

  const refreshMonthOrders = async () => {
    const monthData = await fetchMonthOrders(currentMonth)
    setOrders(monthData.orders ?? [])
    setSummary(monthData.summary ?? { total_orders: 0, gross_sales: 0, total_discounts: 0, repeat_orders: 0 })
  }

  const refreshMenu = async () => {
    setMenuItems(await fetchMenuItems())
  }

  const changeOrderStatus = async (orderId, status) => {
    await updateOrderStatus(orderId, status)
    await refreshMonthOrders()
  }

  const removeOrder = async (orderId) => {
    await deleteOrder(orderId)
    await refreshMonthOrders()
  }

  const startOrderForCustomer = (customer) => {
    const today = todayString()
    setCurrentMonth(today.slice(0, 7))
    setSelectedDate(today)
    setEditingOrder(null)
    setPrefillCustomer(customer)
    setOrderModalOpen(true)
  }

  const closeOrderModal = () => {
    setOrderModalOpen(false)
    setPrefillCustomer(null)
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800">
      <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl bg-red-600 text-white shadow-sm">
              <CalendarDays size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">Bilao · Lechon · Catering</p>
              <h1 className="text-lg font-bold tracking-tight text-stone-900 sm:text-xl">Order Calendar</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={openNewOrder} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"><Plus size={17} /> New Order</button>
            <button type="button" onClick={() => setSukiModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"><UsersRound size={16} /><span className="hidden md:inline">Suki Customers</span><span className="md:hidden">Suki</span></button>
            <button type="button" onClick={() => setMenuModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"><Utensils size={16} /><span className="hidden md:inline">Packages &amp; Lechon</span><span className="md:hidden">Menu</span></button>
            <div className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${connection === 'connected' ? 'bg-emerald-50 text-emerald-800' : connection === 'disconnected' ? 'bg-rose-50 text-rose-700' : 'bg-stone-100 text-stone-600'}`}>
              {connection === 'connected' ? <CheckCircle2 size={16} /> : connection === 'disconnected' ? <CircleAlert size={16} /> : <RefreshCw className="animate-spin" size={16} />}
              <span>
                {connection === 'connected'
                  ? `${packageCount} packages · ${lechonCount} Lechon`
                  : connection === 'disconnected' ? 'API offline' : 'Connecting…'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        {error && (
          <div role="status" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading monthly summary">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl border border-stone-200 bg-white" />)}</div> : <MonthlySummaryBar summary={summary} />}

        <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <OrderCalendar
              currentMonth={currentMonth}
              onChangeMonth={setCurrentMonth}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              orders={orders}
              onQuickNewOrder={quickNewOrder}
            />
          </div>

          <div className="lg:sticky lg:top-24 lg:col-span-4">
          <DayAgendaPanel
            selectedDate={selectedDate}
            orders={selectedOrders}
            onNewOrder={openNewOrder}
            onEditOrder={(order) => { setEditingOrder(order); setPrefillCustomer(null); setOrderModalOpen(true) }}
            onDeleteOrder={removeOrder}
            onStatusChange={changeOrderStatus}
          />
          </div>
        </section>

      </main>

      <OrderFormModal
        isOpen={orderModalOpen}
        onClose={closeOrderModal}
        onSave={saveOrder}
        menuItems={menuItems}
        defaultDate={selectedDate}
        editingOrder={editingOrder}
        initialCustomer={prefillCustomer}
      />
      <SukiTrackerModal isOpen={sukiModalOpen} onClose={() => setSukiModalOpen(false)} onStartOrderForCustomer={startOrderForCustomer} />
      <MenuManagerModal isOpen={menuModalOpen} onClose={() => setMenuModalOpen(false)} menuItems={menuItems} onRefreshMenu={refreshMenu} />
    </div>
  )
}
