import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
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
        setError('Could not reach the backend. Start the Laravel API and refresh to load calendar data.')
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
    setUsersModalOpen(false)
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
      <div className="min-h-screen bg-[#F6EFE4] text-[#24130D] flex items-center justify-center px-4">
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
    <div className="min-h-screen bg-[#F6EFE4] text-[#24130D]">
      <header className="sticky top-0 z-30 border-b border-[#DFCEB8] bg-[#FFFDF9]/95 shadow-xs backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl bg-[#24130D] text-[#E6B14A] shadow-xs">
              <CalendarDays size={22} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B83A14]">
                Bilao · Lechon · Catering
              </p>
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg font-bold tracking-tight text-[#24130D] sm:text-xl">
                  Order Calendar
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-[#F3E9DC] px-2.5 py-0.5 text-xs font-medium text-[#5C443A]">
                  {currentUser.name} · {currentUser.role}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openNewOrder}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B83A14] px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-xs transition hover:bg-[#992E0E] cursor-pointer"
            >
              <Plus size={17} /> New Order
            </button>

            <button
              type="button"
              onClick={() => setSukiModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFCEB8] bg-[#FAF5EE] px-3.5 py-2.5 text-sm font-semibold text-[#3C241B] hover:bg-[#F3E9DC] cursor-pointer"
            >
              <UsersRound size={16} />
              <span className="hidden md:inline">Suki Customers</span>
              <span className="md:hidden">Suki</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFCEB8] bg-[#FAF5EE] px-3.5 py-2.5 text-sm font-semibold text-[#3C241B] hover:bg-[#F3E9DC] cursor-pointer"
            >
              <Utensils size={16} />
              <span className="hidden md:inline">Packages &amp; Lechon</span>
              <span className="md:hidden">Menu</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={openUsersModal}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D99B26]/60 bg-[#FEF7E6] px-3.5 py-2.5 text-sm font-semibold text-[#6E4506] hover:bg-[#FBEEC9] cursor-pointer"
              >
                <ShieldCheck size={16} />
                <span>Users</span>
                {pendingCount > 0 && (
                  <span className="rounded-full bg-[#B83A14] px-2 py-0.5 text-[11px] font-bold text-white">
                    {pendingCount} pending
                  </span>
                )}
              </button>
            )}

            <div
              className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
                connection === 'connected'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                  : connection === 'disconnected'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-[#F3E9DC] text-[#5C443A]'
              }`}
            >
              {connection === 'connected' ? (
                <CheckCircle2 size={16} />
              ) : connection === 'disconnected' ? (
                <CircleAlert size={16} />
              ) : (
                <RefreshCw className="animate-spin" size={16} />
              )}
              <span>
                {connection === 'connected'
                  ? `${packageCount} packages · ${lechonCount} Lechon`
                  : connection === 'disconnected'
                    ? 'API offline'
                    : 'Connecting…'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFCEB8] bg-[#FFFDF9] px-3 py-2.5 text-xs font-semibold text-[#5C443A] hover:bg-[#F3E9DC] hover:text-[#24130D] cursor-pointer"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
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
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Loading monthly summary"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-[#DFCEB8] bg-[#FFFDF9]"
              />
            ))}
          </div>
        ) : (
          <MonthlySummaryBar summary={summary} />
        )}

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

      {isAdmin && usersModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24130D]/50 p-4 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setUsersModalOpen(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-users-title"
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#DFCEB8] bg-[#FFFDF9] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[#E8DAC6] bg-[#FAF5EE] px-6 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B83A14]">
                  Admin Controls
                </p>
                <h2 id="admin-users-title" className="text-lg font-bold text-[#24130D]">
                  User Approvals &amp; Roles
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUsersModalOpen(false)}
                aria-label="Close user management"
                className="grid size-9 place-items-center rounded-xl text-[#6E564B] hover:bg-[#EFE4D4] hover:text-[#24130D] cursor-pointer"
              >
                <X size={18} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-6">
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
                            className="rounded-xl border border-[#D8C5AC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#24130D] outline-none disabled:opacity-60"
                          >
                            <option value="staff">staff</option>
                            <option value="admin">admin</option>
                          </select>

                          {user.approval_status !== 'approved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApprovalChange(user.id, 'approved')}
                              className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}

                          {user.approval_status !== 'rejected' && !isSelf && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApprovalChange(user.id, 'rejected')}
                              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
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
                              className="grid size-8 place-items-center rounded-xl border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 size={14} />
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