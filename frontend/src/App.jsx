import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UsersRound,
  Utensils,
  X,
} from 'lucide-react'
import {
  createOrder,
  deleteOrder,
  deleteUser,
  fetchCurrentUser,
  fetchMenuItems,
  fetchMonthOrders,
  fetchUsers,
  getStoredToken,
  logoutUser,
  updateOrder,
  updateOrderStatus,
  updateUserApproval,
  updateUserRole,
} from './api/client'
import LoginScreen from './components/LoginScreen'
import MonthlySummaryBar from './components/MonthlySummaryBar'
import DayAgendaPanel from './components/DayAgendaPanel'
import MenuManagerModal from './components/MenuManagerModal'
import OrderFormModal from './components/OrderFormModal'
import OrderCalendar from './components/OrderCalendar'
import SukiTrackerModal from './components/SukiTrackerModal'

const todayString = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const EMPTY_SUMMARY = {
  total_orders: 0,
  gross_sales: 0,
  total_discounts: 0,
  total_downpayment: 0,
  repeat_orders: 0,
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(() => Boolean(getStoredToken()))

  const [menuItems, setMenuItems] = useState([])
  const [orders, setOrders] = useState([])
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [currentMonth, setCurrentMonth] = useState(() => todayString().slice(0, 7))
  const [selectedDate, setSelectedDate] = useState(todayString)
  const [mobileTab, setMobileTab] = useState('agenda') // 'agenda' | 'calendar'
  const [connection, setConnection] = useState('checking')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [orderModalOpen, setOrderModalOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState(null)
  const [prefillCustomer, setPrefillCustomer] = useState(null)
  const [sukiModalOpen, setSukiModalOpen] = useState(false)
  const [menuModalOpen, setMenuModalOpen] = useState(false)

  const [usersModalOpen, setUsersModalOpen] = useState(false)
  const [usersList, setUsersList] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [userBusyId, setUserBusyId] = useState(null)
  const [userError, setUserError] = useState('')

  const isAdmin = currentUser?.role === 'admin'

  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null)
      setOrders([])
      setSummary(EMPTY_SUMMARY)
      setUsersList([])
      setUsersModalOpen(false)
      setAuthChecking(false)
    }

    window.addEventListener('orderflow:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('orderflow:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setAuthChecking(false)
      return
    }

    let active = true
    setAuthChecking(true)

    fetchCurrentUser()
      .then((user) => {
        if (!active) return
        setCurrentUser(user)
      })
      .catch(() => {
        if (!active) return
        setCurrentUser(null)
      })
      .finally(() => {
        if (active) setAuthChecking(false)
      })

    return () => {
      active = false
    }
  }, [])

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return
    setUsersLoading(true)
    setUserError('')
    try {
      const data = await fetchUsers()
      setUsersList(data)
    } catch (err) {
      setUserError(err.response?.data?.message || 'Could not load user accounts.')
    } finally {
      setUsersLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    if (!currentUser) return

    let active = true
    setLoading(true)

    Promise.all([fetchMenuItems(), fetchMonthOrders(currentMonth)])
      .then(([menu, monthData]) => {
        if (!active) return
        setMenuItems(menu)
        setOrders(monthData.orders ?? [])
        setSummary(monthData.summary ?? EMPTY_SUMMARY)
        setConnection('connected')
        setLoading(false)
        setError('')
      })
      .catch(() => {
        if (!active) return
        setConnection('disconnected')
        setLoading(false)
        setError('Could not reach the backend. Check your connection and refresh to load calendar data.')
      })

    return () => {
      active = false
    }
  }, [currentUser, currentMonth])

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      loadUsers()
    }
  }, [currentUser, loadUsers])

  const pendingCount = useMemo(
    () => usersList.filter((u) => u.approval_status === 'pending').length,
    [usersList],
  )
  const lechonCount = useMemo(
    () => menuItems.filter((item) => item.category === 'Lechon').length,
    [menuItems],
  )
  const packageCount = menuItems.length - lechonCount
  const selectedOrders = useMemo(
    () => orders.filter((order) => order.order_date === selectedDate),
    [orders, selectedDate],
  )

  const openUsersModal = async () => {
    setUsersModalOpen(true)
    await loadUsers()
  }

  const handleApprovalChange = async (userId, approvalStatus) => {
    setUserBusyId(userId)
    setUserError('')
    try {
      const updated = await updateUserApproval(userId, approvalStatus)
      setUsersList((prev) => prev.map((u) => (u.id === userId ? updated : u)))
    } catch (err) {
      setUserError(err.response?.data?.message || 'Could not update approval status.')
    } finally {
      setUserBusyId(null)
    }
  }

  const handleRoleChange = async (userId, nextRole) => {
    setUserBusyId(userId)
    setUserError('')
    try {
      const updated = await updateUserRole(userId, nextRole)
      setUsersList((prev) => prev.map((u) => (u.id === userId ? updated : u)))
    } catch (err) {
      setUserError(err.response?.data?.message || 'Could not update user role.')
    } finally {
      setUserBusyId(null)
    }
  }

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Remove account for ${user.name} (${user.email})?`)) return
    setUserBusyId(user.id)
    setUserError('')
    try {
      await deleteUser(user.id)
      setUsersList((prev) => prev.filter((u) => u.id !== user.id))
    } catch (err) {
      setUserError(err.response?.data?.message || 'Could not delete user.')
    } finally {
      setUserBusyId(null)
    }
  }

  const handleLogout = async () => {
    await logoutUser()
    setCurrentUser(null)
    setOrders([])
    setSummary(EMPTY_SUMMARY)
    setUsersList([])
    setUsersModalOpen(false)
  }

  const handleSelectDate = (dateStr) => {
    setSelectedDate(dateStr)
    setMobileTab('agenda')
  }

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

  const refreshMonthOrders = async () => {
    const monthData = await fetchMonthOrders(currentMonth)
    setOrders(monthData.orders ?? [])
    setSummary(monthData.summary ?? EMPTY_SUMMARY)
  }

  const saveOrder = async (payload) => {
    if (editingOrder) {
      await updateOrder(editingOrder.id, payload)
    } else {
      await createOrder(payload)
    }

    await refreshMonthOrders()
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

  if (authChecking) {
    return (
      <div className="min-h-dvh bg-[#F6EFE4] text-[#24130D] flex items-center justify-center px-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#DFCEB8] bg-[#FFFDF9] px-5 py-3.5 text-sm font-medium shadow-sm">
          <RefreshCw size={16} className="animate-spin text-[#B83A14]" />
          <span>Checking session…</span>
        </div>
      </div>
    )
  }

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={(user) => setCurrentUser(user)} />
  }

  return (
    <div className="min-h-dvh bg-[#F6EFE4] pb-24 text-[#24130D] md:pb-8">
      {/* Compact Mobile Header / Full Desktop Header */}
      <header className="sticky top-0 z-30 border-b border-[#DFCEB8] bg-[#FFFDF9]/95 shadow-xs backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-3.5 py-2.5 sm:px-6 lg:px-8 lg:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#24130D] text-[#E6B14A] shadow-xs sm:size-11">
              <CalendarDays size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold uppercase tracking-[0.16em] text-[#B83A14] sm:text-[11px]">
                Bilao · Lechon · Catering
              </p>
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-[#24130D] sm:text-xl">
                  Order Calendar
                </h1>
                <span className="inline-flex items-center rounded-full bg-[#F3E9DC] px-2 py-0.5 text-[11px] font-medium text-[#5C443A] sm:px-2.5 sm:text-xs">
                  {currentUser.name}
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Action Bar */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={openNewOrder}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#B83A14] px-4 py-2 text-sm font-semibold text-[#FFFDF9] shadow-xs transition hover:bg-[#992E0E] cursor-pointer"
            >
              <Plus size={17} /> New Order
            </button>

            <button
              type="button"
              onClick={() => setSukiModalOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#DFCEB8] bg-[#FAF5EE] px-3.5 py-2 text-sm font-semibold text-[#3C241B] hover:bg-[#F3E9DC] cursor-pointer"
            >
              <UsersRound size={16} />
              <span>Suki Customers</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuModalOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#DFCEB8] bg-[#FAF5EE] px-3.5 py-2 text-sm font-semibold text-[#3C241B] hover:bg-[#F3E9DC] cursor-pointer"
            >
              <Utensils size={16} />
              <span>Packages &amp; Lechon</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={openUsersModal}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D99B26]/60 bg-[#FEF7E6] px-3.5 py-2 text-sm font-semibold text-[#6E4506] hover:bg-[#FBEEC9] cursor-pointer"
              >
                <ShieldCheck size={16} />
                <span>Users</span>
                {pendingCount > 0 && (
                  <span className="rounded-full bg-[#B83A14] px-2 py-0.5 text-[11px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
            )}

            <div
              className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
                connection === 'connected'
                  ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-800'
                  : connection === 'disconnected'
                    ? 'border border-rose-200 bg-rose-50 text-rose-700'
                    : 'bg-[#F3E9DC] text-[#5C443A]'
              }`}
            >
              {connection === 'connected' ? (
                <CheckCircle2 size={15} />
              ) : connection === 'disconnected' ? (
                <CircleAlert size={15} />
              ) : (
                <RefreshCw className="animate-spin" size={15} />
              )}
              <span>
                {connection === 'connected'
                  ? `${packageCount} pkg · ${lechonCount} lechon`
                  : connection === 'disconnected'
                    ? 'Offline'
                    : 'Syncing…'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DFCEB8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#5C443A] hover:bg-[#F3E9DC] hover:text-[#24130D] cursor-pointer"
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Mobile Compact Status + Sign Out */}
          <div className="flex items-center gap-1.5 md:hidden">
            <span
              title={connection === 'connected' ? 'API Connected' : 'API Status'}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                connection === 'connected'
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : connection === 'disconnected'
                    ? 'border border-rose-200 bg-rose-50 text-rose-700'
                    : 'bg-[#F3E9DC] text-[#5C443A]'
              }`}
            >
              {connection === 'connected' ? (
                <CheckCircle2 size={13} />
              ) : connection === 'disconnected' ? (
                <CircleAlert size={13} />
              ) : (
                <RefreshCw className="animate-spin" size={13} />
              )}
              <span>{connection === 'connected' ? 'Live' : connection === 'disconnected' ? 'Offline' : '…'}</span>
            </span>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="grid size-10 place-items-center rounded-xl border border-[#DFCEB8] bg-[#FFFDF9] text-[#5C443A] active:bg-[#F3E9DC]"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 px-3.5 py-4 sm:px-6 lg:space-y-5 lg:px-8 lg:py-7">
        {error && (
          <div
            role="status"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Loading monthly summary"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-[#DFCEB8] bg-[#FFFDF9] sm:h-32"
              />
            ))}
          </div>
        ) : (
          <MonthlySummaryBar summary={summary} />
        )}

        {/* Mobile View Switcher (Agenda vs Calendar) */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DFCEB8] bg-[#FFFDF9] p-1 shadow-xs lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('agenda')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${
              mobileTab === 'agenda'
                ? 'bg-[#24130D] text-[#FFFDF9] shadow-xs'
                : 'text-[#5C443A] hover:bg-[#FAF5EE]'
            }`}
          >
            <ClipboardList size={16} />
            <span>Day Agenda</span>
            {selectedOrders.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  mobileTab === 'agenda'
                    ? 'bg-[#B83A14] text-white'
                    : 'bg-[#F3E9DC] text-[#24130D]'
                }`}
              >
                {selectedOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('calendar')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${
              mobileTab === 'calendar'
                ? 'bg-[#24130D] text-[#FFFDF9] shadow-xs'
                : 'text-[#5C443A] hover:bg-[#FAF5EE]'
            }`}
          >
            <CalendarDays size={16} />
            <span>Month Grid</span>
          </button>
        </div>

        {/* Main Workspace: Tabbed on Mobile, Side-by-Side on Desktop */}
        <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className={`${mobileTab === 'calendar' ? 'block' : 'hidden'} lg:block lg:col-span-8`}>
            <OrderCalendar
              currentMonth={currentMonth}
              onChangeMonth={setCurrentMonth}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              orders={orders}
              onQuickNewOrder={quickNewOrder}
            />
          </div>

          <div
            className={`${mobileTab === 'agenda' ? 'block' : 'hidden'} lg:sticky lg:top-24 lg:block lg:col-span-4`}
          >
            <DayAgendaPanel
              selectedDate={selectedDate}
              orders={selectedOrders}
              onNewOrder={openNewOrder}
              onEditOrder={(order) => {
                setEditingOrder(order)
                setPrefillCustomer(null)
                setOrderModalOpen(true)
              }}
              onDeleteOrder={removeOrder}
              onStatusChange={changeOrderStatus}
            />
          </div>
        </section>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DFCEB8] bg-[#FFFDF9]/95 px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(36,19,13,0.08)] backdrop-blur md:hidden"
      >
        <div className={`grid ${isAdmin ? 'grid-cols-5' : 'grid-cols-4'} items-center gap-1`}>
          <button
            type="button"
            onClick={() => setMobileTab((prev) => (prev === 'agenda' ? 'calendar' : 'agenda'))}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[#3C241B] active:bg-[#F3E9DC]"
          >
            <CalendarDays size={19} className="text-[#B83A14]" />
            <span className="text-[11px] font-semibold">
              {mobileTab === 'agenda' ? 'Calendar' : 'Agenda'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSukiModalOpen(true)}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[#3C241B] active:bg-[#F3E9DC]"
          >
            <UsersRound size={19} />
            <span className="text-[11px] font-semibold">Suki</span>
          </button>

          {/* Center Primary CTA */}
          <button
            type="button"
            onClick={openNewOrder}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-[#B83A14] px-2 py-1 text-[#FFFDF9] shadow-sm active:bg-[#992E0E]"
          >
            <Plus size={20} />
            <span className="text-[11px] font-bold">New Order</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuModalOpen(true)}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[#3C241B] active:bg-[#F3E9DC]"
          >
            <Utensils size={19} />
            <span className="text-[11px] font-semibold">Menu</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={openUsersModal}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[#6E4506] active:bg-[#FBEEC9]"
            >
              <ShieldCheck size={19} />
              <span className="text-[11px] font-semibold">Users</span>
              {pendingCount > 0 && (
                <span className="absolute top-1 right-2.5 grid min-w-[18px] place-items-center rounded-full bg-[#B83A14] px-1 text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              )}
            </button>
          )}
        </div>
      </nav>

      {/* Bottom-Sheet on Mobile / Centered Modal on Desktop for Admin Users */}
      {isAdmin && usersModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#24130D]/55 backdrop-blur-xs sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setUsersModalOpen(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-users-title"
            className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#DFCEB8] bg-[#FFFDF9] shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-[#DFCEB8] sm:hidden" />
            <header className="flex items-center justify-between border-b border-[#E8DAC6] bg-[#FAF5EE] px-5 py-3.5 sm:px-6 sm:py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B83A14]">
                  Admin Controls
                </p>
                <h2 id="admin-users-title" className="text-base font-bold text-[#24130D] sm:text-lg">
                  User Approvals &amp; Roles
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUsersModalOpen(false)}
                aria-label="Close user management"
                className="grid size-10 place-items-center rounded-xl text-[#6E564B] hover:bg-[#EFE4D4] hover:text-[#24130D] cursor-pointer"
              >
                <X size={20} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6">
              {userError && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
                  {userError}
                </div>
              )}

              {usersLoading ? (
                <p className="py-8 text-center text-sm text-[#6E564B]">Loading user accounts…</p>
              ) : usersList.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6E564B]">No accounts found.</p>
              ) : (
                <div className="space-y-3">
                  {usersList.map((user) => {
                    const isSelf = Number(user.id) === Number(currentUser.id)
                    const busy = userBusyId === user.id

                    return (
                      <div
                        key={user.id}
                        className="flex flex-col gap-3 rounded-2xl border border-[#E6D8C5] bg-[#FAF5EE]/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-bold text-[#24130D]">{user.name}</p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                user.approval_status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : user.approval_status === 'rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {user.approval_status}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#6E564B]">{user.email}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Role for ${user.name}`}
                            disabled={busy || isSelf}
                            value={user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            className="min-h-[40px] rounded-xl border border-[#D8C5AC] bg-white px-3 py-1.5 text-base font-semibold text-[#24130D] outline-none disabled:opacity-60 sm:text-xs"
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>

                          {user.approval_status !== 'approved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApprovalChange(user.id, 'approved')}
                              className="min-h-[40px] rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}

                          {user.approval_status !== 'rejected' && !isSelf && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApprovalChange(user.id, 'rejected')}
                              className="min-h-[40px] rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          )}

                          {!isSelf && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteUser(user)}
                              aria-label={`Delete ${user.name}`}
                              className="grid size-10 place-items-center rounded-xl border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <OrderFormModal
        isOpen={orderModalOpen}
        onClose={closeOrderModal}
        onSave={saveOrder}
        menuItems={menuItems}
        defaultDate={selectedDate}
        editingOrder={editingOrder}
        initialCustomer={prefillCustomer}
      />
      <SukiTrackerModal
        isOpen={sukiModalOpen}
        onClose={() => setSukiModalOpen(false)}
        onStartOrderForCustomer={startOrderForCustomer}
      />
      <MenuManagerModal
        isOpen={menuModalOpen}
        onClose={() => setMenuModalOpen(false)}
        menuItems={menuItems}
        onRefreshMenu={refreshMenu}
      />
    </div>
  )
}