import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LoaderCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { fetchCustomers } from '../api/client'
import { formatPeso } from '../utils/formatters'

const FILTERS = ['All', 'Bilao & Party Packages', 'Lechon', 'Under ₱2,500', '₱2,500–₱4,000', '₱4,500+']
const EMPTY_CUSTOMIZER = {
  menuItemId: '',
  variant: '',
  swaps: {},
  activeSwapIndex: null,
  addons: [],
  quantity: 1,
  customPrice: '',
  notes: '',
}
const EMPTY_ORDER = (date) => ({
  customerName: '',
  cpNo: '',
  location: '',
  orderDate: date,
  deliveryTime: '',
  status: 'Reserved',
  deliveryFee: '0',
  discountAmount: '0',
  downpayment: '0',
  notes: '',
  items: [],
})

const input =
  'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-base text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-400 focus:ring-2 focus:ring-red-100 sm:min-h-[40px] sm:text-sm'
const label = 'mb-1.5 block text-xs font-semibold text-stone-600'

function hydrateOrder(order, date, menuItems, initialCustomer) {
  if (!order) {
    return {
      ...EMPTY_ORDER(date),
      customerName: initialCustomer?.name ?? '',
      cpNo: initialCustomer?.cp_no ?? '',
      location: initialCustomer?.default_location ?? '',
    }
  }
  return {
    customerName: order.customer_name ?? '',
    cpNo: order.cp_no ?? '',
    location: order.location ?? '',
    orderDate: typeof order.order_date === 'string' ? order.order_date.slice(0, 10) : date,
    deliveryTime: order.delivery_time ?? '',
    status: order.status ?? 'Reserved',
    deliveryFee: String(order.delivery_fee ?? 0),
    discountAmount: String(order.discount_amount ?? 0),
    downpayment: String(order.downpayment ?? 0),
    notes: order.notes ?? '',
    items: (order.items ?? []).map((item, index) => ({
      key: `edit-${item.id ?? index}`,
      menuItemId: item.menu_item_id ?? '',
      itemName: item.item_name,
      variant: item.variant ?? '',
      customizedDishes: item.customized_dishes ?? [],
      selectedAddons: item.selected_addons ?? [],
      quantity: Number(item.quantity ?? 1),
      baseUnitPrice: Number(item.base_unit_price ?? 0),
      customUnitPrice: Number(item.custom_unit_price ?? 0),
      notes: item.notes ?? '',
      menuItem: menuItems.find((candidate) => String(candidate.id) === String(item.menu_item_id)),
    })),
  }
}

export default function OrderFormModal({
  isOpen,
  onClose,
  onSave,
  menuItems = [],
  defaultDate,
  editingOrder = null,
  initialCustomer = null,
}) {
  const [order, setOrder] = useState(() =>
    hydrateOrder(editingOrder, defaultDate, menuItems, initialCustomer),
  )
  const [mobileStep, setMobileStep] = useState('menu') // 'menu' | 'checkout'
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [customizer, setCustomizer] = useState(EMPTY_CUSTOMIZER)
  const [customerMatches, setCustomerMatches] = useState([])
  const [customerOpen, setCustomerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setOrder(hydrateOrder(editingOrder, defaultDate, menuItems, initialCustomer))
    setMobileStep(editingOrder ? 'checkout' : 'menu')
    setFilter('All')
    setQuery('')
    setCustomizer(EMPTY_CUSTOMIZER)
    setCustomerMatches([])
    setCustomerOpen(false)
    setError('')
  }, [isOpen, editingOrder, defaultDate, menuItems, initialCustomer])

  useEffect(() => {
    if (!isOpen || editingOrder || order.customerName.trim().length < 2) {
      setCustomerMatches([])
      setCustomerOpen(false)
      return undefined
    }
    let current = true
    const timer = setTimeout(
      () =>
        fetchCustomers(order.customerName.trim())
          .then((customers) => {
            if (current) {
              setCustomerMatches(customers)
              setCustomerOpen(true)
            }
          })
          .catch(() => {
            if (current) setCustomerMatches([])
          }),
      300,
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [isOpen, editingOrder, order.customerName])

  const visibleMenu = useMemo(
    () =>
      menuItems.filter((item) => {
        const price = Number(item.base_price)
        const categoryMatch =
          filter === 'All' ||
          filter === 'Under ₱2,500' ||
          filter === '₱2,500–₱4,000' ||
          filter === '₱4,500+'
            ? true
            : item.category === filter
        const priceMatch =
          filter === 'Under ₱2,500'
            ? price < 2500
            : filter === '₱2,500–₱4,000'
              ? price >= 2500 && price <= 4000
              : filter === '₱4,500+'
                ? price >= 4500
                : true
        const haystack = [item.name, item.category, item.pax_info, ...(item.included_dishes ?? [])]
          .join(' ')
          .toLocaleLowerCase()
        const normalizedQuery = query.trim().toLocaleLowerCase().replace(/[₱,\s]/g, '')
        const normalizedPrice = String(item.base_price ?? '')
          .toLocaleLowerCase()
          .replace(/[₱,\s]/g, '')
        return (
          categoryMatch &&
          priceMatch &&
          (!query.trim() ||
            haystack.includes(query.trim().toLocaleLowerCase()) ||
            normalizedPrice.includes(normalizedQuery))
        )
      }),
    [filter, menuItems, query],
  )

  const activeItem = menuItems.find((item) => String(item.id) === String(customizer.menuItemId))
  const chosenVariant = activeItem?.variants?.find((variant) => variant.name === customizer.variant)
  const chosenSwaps = (activeItem?.included_dishes ?? [])
    .map((original, index) => {
      const chosen = customizer.swaps[index]
      return {
        original,
        chosen: chosen?.name ?? original,
        price_delta: Number(chosen?.price_delta ?? 0),
      }
    })
    .filter((dish) => dish.original !== dish.chosen)
  const chosenAddons = (activeItem?.available_addons ?? []).filter((addon) =>
    customizer.addons.includes(addon.name),
  )
  const standardPrice =
    Number(activeItem?.base_price ?? 0) +
    Number(chosenVariant?.price_delta ?? 0) +
    chosenSwaps.reduce((sum, swap) => sum + swap.price_delta, 0) +
    chosenAddons.reduce((sum, addon) => sum + Number(addon.price), 0)
  const unitPrice =
    customizer.customPrice === '' ? standardPrice : Number(customizer.customPrice)

  const totalItemCount = order.items.reduce((sum, item) => sum + Number(item.quantity || 1), 0)
  const subtotal = order.items.reduce(
    (sum, item) => sum + Number(item.customUnitPrice) * Number(item.quantity),
    0,
  )
  const deliveryFee = Number(order.deliveryFee || 0)
  const discount = Number(order.discountAmount || 0)
  const grandTotal = Math.max(0, subtotal + deliveryFee - discount)
  const downpayment = Math.min(grandTotal, Math.max(0, Number(order.downpayment || 0)))
  const balanceDue = Math.max(0, grandTotal - downpayment)

  if (!isOpen) return null

  const setOrderField = (field, value) =>
    setOrder((current) => ({ ...current, [field]: value }))

  const selectItem = (item) => {
    setCustomizer({
      ...EMPTY_CUSTOMIZER,
      menuItemId: item.id,
      variant: item.variants?.[0]?.name ?? '',
    })
  }

  const quickAddItem = (event, item) => {
    event.stopPropagation()
    const defaultVariant = item.variants?.[0] ?? null
    const basePrice =
      Number(item.base_price ?? 0) + Number(defaultVariant?.price_delta ?? 0)

    const configured = {
      key: `new-${Date.now()}-${Math.random()}`,
      menuItemId: item.id,
      itemName: item.name,
      variant: defaultVariant?.name ?? null,
      customizedDishes: [],
      selectedAddons: [],
      quantity: 1,
      baseUnitPrice: Math.max(0, basePrice),
      customUnitPrice: Math.max(0, basePrice),
      notes: '',
      menuItem: item,
    }
    setOrder((current) => ({ ...current, items: [...current.items, configured] }))
  }

  const updateDishSwap = (index, option) => {
    setCustomizer((current) => ({
      ...current,
      swaps: {
        ...current.swaps,
        [index]: option ? { name: option.name, price_delta: Number(option.price_delta) } : undefined,
      },
      activeSwapIndex: null,
      customPrice: '',
    }))
  }

  const addItem = () => {
    if (!activeItem) return
    const configured = {
      key: `new-${Date.now()}-${Math.random()}`,
      menuItemId: activeItem.id,
      itemName: activeItem.name,
      variant: customizer.variant || null,
      customizedDishes: chosenSwaps,
      selectedAddons: chosenAddons,
      quantity: Math.max(1, Number(customizer.quantity) || 1),
      baseUnitPrice: Math.max(0, standardPrice),
      customUnitPrice: Math.max(0, unitPrice),
      notes: customizer.notes.trim(),
      menuItem: activeItem,
    }
    setOrder((current) => ({ ...current, items: [...current.items, configured] }))
    setCustomizer(EMPTY_CUSTOMIZER)
  }

  const updateCartItem = (key, changes) =>
    setOrder((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    }))

  const submit = async (event) => {
    event.preventDefault()
    if (order.items.length === 0) {
      setError('Add at least one item to the order.')
      setMobileStep('menu')
      return
    }
    if (!order.customerName.trim() || !order.cpNo.trim() || !order.location.trim()) {
      setError('Fill in customer name, CP number, and location.')
      setMobileStep('checkout')
      return
    }
    setSaving(true)
    setError('')
    const payload = {
      customer_name: order.customerName.trim(),
      cp_no: order.cpNo.trim(),
      location: order.location.trim(),
      order_date: order.orderDate,
      delivery_time: order.deliveryTime || null,
      status: order.status,
      delivery_fee: deliveryFee,
      discount_amount: discount,
      downpayment,
      notes: order.notes.trim() || null,
      items: order.items.map((item) => ({
        menu_item_id: item.menuItemId || null,
        item_name: item.itemName,
        variant: item.variant || null,
        customized_dishes: item.customizedDishes ?? [],
        selected_addons: item.selectedAddons ?? [],
        quantity: Number(item.quantity),
        base_unit_price: Number(item.baseUnitPrice),
        custom_unit_price: Number(item.customUnitPrice),
        notes: item.notes || null,
      })),
    }
    try {
      await onSave(payload)
      onClose()
    } catch (saveError) {
      const validation = saveError?.response?.data?.errors
      setError(
        validation
          ? Object.values(validation).flat()[0]
          : saveError?.response?.data?.message || 'Could not save this order. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  const chooseCustomer = (customer) => {
    setOrder((current) => ({
      ...current,
      customerName: customer.name ?? '',
      cpNo: customer.cp_no ?? '',
      location: customer.default_location ?? current.location,
    }))
    setCustomerOpen(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-modal-title"
        className="relative flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-stone-50 shadow-2xl sm:h-[90dvh] sm:rounded-3xl"
      >
        {/* Drag Handle (Mobile) */}
        <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-stone-300 sm:hidden" />

        {/* Clean Header (No Badge/Close Overlap) */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-stone-200 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-red-700">
              Bilao · Lechon · Catering
            </p>
            <h2 id="order-modal-title" className="truncate text-base font-bold text-stone-900 sm:text-lg">
              {editingOrder ? 'Edit order' : 'Build an order'}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileStep((prev) => (prev === 'menu' ? 'checkout' : 'menu'))}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 ring-1 ring-red-200/80 lg:pointer-events-none lg:bg-stone-100 lg:text-stone-700 lg:ring-0"
            >
              <ShoppingBag size={14} />
              <span>{totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close order form"
              className="grid size-10 place-items-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {/* Mobile 2-Step Switcher */}
        <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-stone-200 bg-stone-100 px-3 py-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileStep('menu')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
              mobileStep === 'menu'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white text-stone-600'
            }`}
          >
            <UtensilsCrossed size={14} />
            <span>1. Menu &amp; Packages</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileStep('checkout')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
              mobileStep === 'checkout'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white text-stone-600'
            }`}
          >
            <UserCheck size={14} />
            <span>2. Customer &amp; Cart</span>
            {totalItemCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  mobileStep === 'checkout' ? 'bg-red-600 text-white' : 'bg-red-100 text-red-700'
                }`}
              >
                {totalItemCount}
              </span>
            )}
          </button>
        </div>

        <form
          onSubmit={submit}
          className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]"
        >
          {/* LEFT / STEP 1: MENU CATALOG */}
          <div
            className={`${
              mobileStep === 'menu' ? 'block' : 'hidden'
            } min-h-0 overflow-y-auto p-3.5 sm:p-5 lg:block lg:border-r lg:border-stone-200`}
          >
            <div className="sticky top-0 z-10 -mx-1 bg-stone-50/95 px-1 pb-2.5 pt-0.5 backdrop-blur">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search bilao, lechon, dishes, or price…"
                  className={`${input} pl-10 pr-9`}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-stone-400 hover:bg-stone-100"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {FILTERS.map((itemFilter) => (
                  <button
                    key={itemFilter}
                    type="button"
                    onClick={() => setFilter(itemFilter)}
                    className={`min-h-[34px] shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      filter === itemFilter
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {itemFilter}
                  </button>
                ))}
              </div>
            </div>

            {visibleMenu.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-10 text-center">
                <p className="font-semibold text-stone-700">No matching menu items</p>
                <p className="mt-1 text-xs text-stone-500">Try a different search or filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                {visibleMenu.map((item) => {
                  const selected = String(item.id) === String(customizer.menuItemId)
                  const inCartQty = order.items
                    .filter((cartItem) => String(cartItem.menuItemId) === String(item.id))
                    .reduce((sum, cartItem) => sum + Number(cartItem.quantity || 0), 0)

                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => selectItem(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          selectItem(item)
                        }
                      }}
                      className={`flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-3.5 text-left shadow-xs transition active:scale-[0.99] sm:min-h-36 sm:p-4 ${
                        selected
                          ? 'border-red-500 ring-2 ring-red-100'
                          : 'border-stone-200/90 hover:border-stone-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                item.category === 'Lechon'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-stone-100 text-stone-600'
                              }`}
                            >
                              {item.category === 'Lechon' ? 'Lechon' : 'Bilao'}
                            </span>
                            {item.freebies && (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                Freebie
                              </span>
                            )}
                          </div>

                          {inCartQty > 0 && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              {inCartQty} in cart
                            </span>
                          )}
                        </div>

                        <p className="mt-2 font-bold text-stone-900">{item.name}</p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-stone-500">
                          {item.pax_info ||
                            (item.included_dishes ?? []).slice(0, 2).join(' · ') ||
                            'Made to order'}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                        <span className="text-base font-extrabold tabular-nums text-stone-900">
                          {formatPeso(item.base_price)}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700">
                            Customize
                          </span>
                          <button
                            type="button"
                            onClick={(e) => quickAddItem(e, item)}
                            aria-label={`Quick add ${item.name}`}
                            title="Quick add"
                            className="grid size-9 place-items-center rounded-xl bg-red-600 text-white shadow-xs active:bg-red-700"
                          >
                            <Plus size={17} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* RIGHT / STEP 2: CUSTOMER, CART & TOTALS */}
          <div
            className={`${
              mobileStep === 'checkout' ? 'flex' : 'hidden'
            } min-h-0 flex-col bg-stone-100/70 lg:flex`}
          >
            <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:space-y-4 sm:p-5">
              {/* Cart Section First on Checkout Step so user sees what they picked */}
              <section className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-xs sm:p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-stone-900">Order Cart</h3>
                  <button
                    type="button"
                    onClick={() => setMobileStep('menu')}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 lg:hidden"
                  >
                    <Plus size={13} /> Add more
                  </button>
                </div>

                {order.items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-6 text-center">
                    <ShoppingBag className="mx-auto text-stone-300" size={22} />
                    <p className="mt-2 text-xs font-semibold text-stone-600">No items added yet</p>
                    <button
                      type="button"
                      onClick={() => setMobileStep('menu')}
                      className="mt-2.5 inline-flex items-center gap-1 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white lg:hidden"
                    >
                      Browse Menu
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {order.items.map((item) => {
                      const saved = Math.max(
                        0,
                        Number(item.baseUnitPrice) - Number(item.customUnitPrice),
                      )
                      return (
                        <article
                          key={item.key}
                          className="rounded-xl border border-stone-200 bg-stone-50/50 p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-stone-900">
                                {item.itemName}
                                {item.variant && (
                                  <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                    {item.variant}
                                  </span>
                                )}
                              </p>
                              {item.customizedDishes?.map((dish, index) => (
                                <p
                                  key={`${dish.original}-${index}`}
                                  className="mt-1 text-[11px] text-amber-800"
                                >
                                  {dish.original} → {dish.chosen}
                                </p>
                              ))}
                              {item.selectedAddons?.length > 0 && (
                                <p className="mt-1 text-[11px] text-stone-500">
                                  + {item.selectedAddons.map((addon) => addon.name).join(', ')}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setOrder((current) => ({
                                  ...current,
                                  items: current.items.filter(
                                    (candidate) => candidate.key !== item.key,
                                  ),
                                }))
                              }
                              aria-label="Remove item"
                              className="grid size-8 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                            <div>
                              <label className="mb-1 block text-[10px] font-semibold text-stone-500">
                                Unit Price (₱)
                              </label>
                              <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step="0.01"
                                value={item.customUnitPrice}
                                onChange={(event) =>
                                  updateCartItem(item.key, {
                                    customUnitPrice: Number(event.target.value),
                                  })
                                }
                                className="min-h-[38px] w-28 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-base tabular-nums outline-none focus:border-red-400 sm:text-xs"
                              />
                              {saved > 0 && (
                                <p className="mt-1 text-[10px] text-emerald-700">
                                  <span className="text-stone-400 line-through">
                                    {formatPeso(item.baseUnitPrice)}
                                  </span>{' '}
                                  · Saved {formatPeso(saved)}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2.5">
                              <div className="flex items-center rounded-xl border border-stone-200 bg-white">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  onClick={() =>
                                    updateCartItem(item.key, {
                                      quantity: Math.max(1, Number(item.quantity) - 1),
                                    })
                                  }
                                  className="grid size-9 place-items-center text-stone-600 active:bg-stone-100"
                                >
                                  <Minus size={14} />
                                </button>
                                <span className="min-w-7 text-center text-xs font-bold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  onClick={() =>
                                    updateCartItem(item.key, {
                                      quantity: Number(item.quantity) + 1,
                                    })
                                  }
                                  className="grid size-9 place-items-center text-stone-600 active:bg-stone-100"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                              <span className="min-w-20 text-right text-sm font-bold tabular-nums text-stone-900">
                                {formatPeso(item.customUnitPrice * item.quantity)}
                              </span>
                            </div>
                          </div>

                          {item.notes && (
                            <p className="mt-2 text-[11px] italic text-stone-500">{item.notes}</p>
                          )}
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Customer & Delivery */}
              <section className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-xs sm:p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-stone-900">Customer &amp; delivery</h3>
                  <span className="text-[10px] font-medium text-stone-400">* Required</span>
                </div>
                <div className="space-y-3">
                  <div className="relative">
                    <label className={label} htmlFor="pos-customer">
                      Customer Name *
                    </label>
                    <input
                      id="pos-customer"
                      required
                      maxLength={255}
                      autoComplete="off"
                      className={input}
                      value={order.customerName}
                      onChange={(event) => setOrderField('customerName', event.target.value)}
                      onFocus={() => customerMatches.length && setCustomerOpen(true)}
                      placeholder="Type name or select Suki…"
                    />
                    {customerOpen && customerMatches.length > 0 && (
                      <div className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-xl">
                        {customerMatches.map((customer) => (
                          <button
                            key={customer.id}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => chooseCustomer(customer)}
                            className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-amber-50"
                          >
                            <span className="flex items-center justify-between gap-2 text-xs">
                              <b>{customer.name}</b>
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Suki · {customer.orders_count ?? 0}
                              </span>
                            </span>
                            <span className="mt-1 block truncate text-[11px] text-stone-500">
                              {customer.cp_no} · {customer.default_location}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={label} htmlFor="pos-phone">
                        CP No. *
                      </label>
                      <input
                        id="pos-phone"
                        type="tel"
                        inputMode="tel"
                        required
                        maxLength={30}
                        className={input}
                        value={order.cpNo}
                        onChange={(event) => setOrderField('cpNo', event.target.value)}
                        placeholder="09XX XXX XXXX"
                      />
                    </div>
                    <div>
                      <label className={label} htmlFor="pos-status">
                        Status
                      </label>
                      <select
                        id="pos-status"
                        className={input}
                        value={order.status}
                        onChange={(event) => setOrderField('status', event.target.value)}
                      >
                        {['Reserved', 'Preparing', 'Completed', 'Cancelled'].map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={label} htmlFor="pos-location">
                      Delivery / Pickup Location *
                    </label>
                    <input
                      id="pos-location"
                      required
                      maxLength={255}
                      className={input}
                      value={order.location}
                      onChange={(event) => setOrderField('location', event.target.value)}
                      placeholder="Barangay, street, or Pickup"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={label} htmlFor="pos-date">
                        Order Date *
                      </label>
                      <input
                        id="pos-date"
                        required
                        type="date"
                        className={input}
                        value={order.orderDate}
                        onChange={(event) => setOrderField('orderDate', event.target.value)}
                      />
                    </div>
                    <div>
                      <label className={label} htmlFor="pos-time">
                        Delivery Time
                      </label>
                      <input
                        id="pos-time"
                        className={input}
                        value={order.deliveryTime}
                        onChange={(event) => setOrderField('deliveryTime', event.target.value)}
                        placeholder="11:30 AM"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Fees, Discount & Downpayment */}
              <section className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-xs sm:p-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={label} htmlFor="pos-delivery-fee">
                      Delivery Fee (₱)
                    </label>
                    <input
                      id="pos-delivery-fee"
                      min="0"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      className={`${input} tabular-nums`}
                      value={order.deliveryFee}
                      onChange={(event) => setOrderField('deliveryFee', event.target.value)}
                    />
                  </div>
                  <div>
                    <label className={label} htmlFor="pos-discount">
                      Less Discount (₱)
                    </label>
                    <input
                      id="pos-discount"
                      min="0"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      className={`${input} tabular-nums`}
                      value={order.discountAmount}
                      onChange={(event) => setOrderField('discountAmount', event.target.value)}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className={label} htmlFor="pos-downpayment">
                    Downpayment (₱)
                  </label>
                  <input
                    id="pos-downpayment"
                    min="0"
                    max={grandTotal}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    className={`${input} tabular-nums`}
                    value={order.downpayment}
                    onChange={(event) => setOrderField('downpayment', event.target.value)}
                  />
                </div>

                <label className={`${label} mt-3`} htmlFor="pos-notes">
                  Order Notes
                </label>
                <textarea
                  id="pos-notes"
                  rows="2"
                  className={`${input} resize-y`}
                  value={order.notes}
                  onChange={(event) => setOrderField('notes', event.target.value)}
                  placeholder="Special instructions"
                />

                <div className="mt-3 space-y-1.5 border-t border-stone-100 pt-3 text-xs">
                  <div className="flex justify-between text-stone-500">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatPeso(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-stone-500">
                    <span>Delivery Fee</span>
                    <span className="tabular-nums">+{formatPeso(deliveryFee)}</span>
                  </div>
                  <div
                    className={`flex justify-between ${
                      discount > 0 ? 'font-semibold text-emerald-700' : 'text-stone-500'
                    }`}
                  >
                    <span>Less Discount</span>
                    <span className="tabular-nums">-{formatPeso(discount)}</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-stone-100 pt-2 text-sm font-bold text-stone-900">
                    <span>Grand Total</span>
                    <span className="text-xl tabular-nums text-red-700">
                      {formatPeso(grandTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-amber-800">
                    <span>Downpayment</span>
                    <span className="font-semibold tabular-nums">-{formatPeso(downpayment)}</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-stone-100 pt-2 text-sm font-bold text-stone-900">
                    <span>Balance Due</span>
                    <span className="text-base tabular-nums text-stone-900">
                      {formatPeso(balanceDue)}
                    </span>
                  </div>
                </div>
              </section>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {error}
                </p>
              )}
            </div>
          </div>

          {/* STICKY SMART FOOTER */}
          <footer className="col-span-full shrink-0 border-t border-stone-200 bg-white px-4 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-stone-500">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} · Bal:{' '}
                  <span className="font-semibold tabular-nums text-stone-700">
                    {formatPeso(balanceDue)}
                  </span>
                </p>
                <p className="text-lg font-extrabold tabular-nums text-red-700">
                  {formatPeso(grandTotal)}
                </p>
              </div>

              {/* Mobile Step 1 Action: Proceed to Customer & Cart */}
              {mobileStep === 'menu' && (
                <button
                  type="button"
                  disabled={order.items.length === 0}
                  onClick={() => setMobileStep('checkout')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 lg:hidden"
                >
                  <span>Next: Details</span>
                  <ArrowRight size={17} />
                </button>
              )}

              {/* Mobile Step 2 Actions: Back + Save Order */}
              {mobileStep === 'checkout' && (
                <div className="flex items-center gap-2 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileStep('menu')}
                    aria-label="Back to menu"
                    className="grid size-[46px] place-items-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 active:bg-stone-100"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <button
                    type="submit"
                    disabled={saving || order.items.length === 0}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}
                    <span>{saving ? 'Saving…' : editingOrder ? 'Update' : 'Save Order'}</span>
                  </button>
                </div>
              )}

              {/* Desktop Submit Button */}
              <button
                type="submit"
                disabled={saving || order.items.length === 0}
                className="hidden min-h-[44px] items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
              >
                {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}
                <span>{saving ? 'Saving order…' : editingOrder ? 'Save Changes' : 'Save Order'}</span>
              </button>
            </div>
          </footer>
        </form>

        {/* ITEM CUSTOMIZER BOTTOM SHEET / OVERLAY */}
        {activeItem && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 backdrop-blur-xs sm:items-center sm:p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setCustomizer(EMPTY_CUSTOMIZER)
            }}
          >
            <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-white shadow-2xl sm:rounded-3xl">
              <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-stone-300 sm:hidden" />
              <div className="flex items-start justify-between gap-3 border-b border-stone-100 px-5 py-3.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-red-700">
                    Customize item
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-stone-900">{activeItem.name}</h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Standard:{' '}
                    <span className="font-bold tabular-nums text-stone-800">
                      {formatPeso(standardPrice)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomizer(EMPTY_CUSTOMIZER)}
                  aria-label="Close item customizer"
                  className="grid size-9 place-items-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                {activeItem.freebies && (
                  <p className="mb-3 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    {activeItem.freebies}
                  </p>
                )}

                {activeItem.variants?.length > 0 && (
                  <div className="mb-4">
                    <p className={label}>Weight / size</p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.variants.map((variant) => {
                        const price =
                          Number(activeItem.base_price) + Number(variant.price_delta ?? 0)
                        return (
                          <button
                            key={variant.name}
                            type="button"
                            onClick={() =>
                              setCustomizer((current) => ({
                                ...current,
                                variant: variant.name,
                                customPrice: '',
                              }))
                            }
                            className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold tabular-nums ${
                              customizer.variant === variant.name
                                ? 'border-red-600 bg-red-50 text-red-700'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-red-200'
                            }`}
                          >
                            {variant.name} <span className="ml-1">{formatPeso(price)}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {activeItem.included_dishes?.length > 0 && (
                  <div className="mb-4">
                    <p className={label}>
                      Included dishes{' '}
                      <span className="font-normal text-stone-400">· tap a dish to swap</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.included_dishes.map((dish, index) => {
                        const swap = customizer.swaps[index]
                        const chosenName = swap?.name ?? dish
                        return (
                          <div key={`${dish}-${index}`} className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setCustomizer((current) => ({
                                  ...current,
                                  activeSwapIndex:
                                    current.activeSwapIndex === index ? null : index,
                                }))
                              }
                              className={`min-h-[36px] rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                swap
                                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                                  : 'border-stone-200 bg-white text-stone-700'
                              }`}
                            >
                              {swap ? `${dish} → ${chosenName}` : dish}
                              <span className="ml-1.5 text-[11px] font-bold text-red-600">
                                {swap ? 'Change' : 'Swap'}
                              </span>
                            </button>
                            {customizer.activeSwapIndex === index && (
                              <div className="absolute left-0 top-full z-20 mt-1 max-h-48 min-w-56 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl">
                                <button
                                  type="button"
                                  onClick={() => updateDishSwap(index, null)}
                                  className="block w-full rounded-lg px-3 py-2 text-left text-xs text-stone-600 hover:bg-stone-50"
                                >
                                  Keep: {dish} (+₱0)
                                </button>
                                {(activeItem.swap_options ?? []).map((option, optionIndex) => (
                                  <button
                                    key={`${option.name}-${optionIndex}`}
                                    type="button"
                                    onClick={() => updateDishSwap(index, option)}
                                    className="block w-full rounded-lg px-3 py-2 text-left text-xs text-stone-700 hover:bg-amber-50"
                                  >
                                    {option.name} (
                                    {Number(option.price_delta) >= 0 ? '+' : '-'}
                                    {formatPeso(Math.abs(Number(option.price_delta)))})
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {activeItem.available_addons?.length > 0 && (
                  <div className="mb-4">
                    <p className={label}>Add-ons</p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.available_addons.map((addon) => {
                        const selected = customizer.addons.includes(addon.name)
                        return (
                          <button
                            key={addon.name}
                            type="button"
                            onClick={() =>
                              setCustomizer((current) => ({
                                ...current,
                                addons: selected
                                  ? current.addons.filter((name) => name !== addon.name)
                                  : [...current.addons, addon.name],
                                customPrice: '',
                              }))
                            }
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                              selected
                                ? 'border-red-300 bg-red-50 text-red-700'
                                : 'border-stone-200 bg-white text-stone-600'
                            }`}
                          >
                            {selected && <Check size={13} />}
                            {addon.name} +{formatPeso(addon.price)}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={label}>Quantity</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      step="1"
                      className={input}
                      value={customizer.quantity}
                      onChange={(event) =>
                        setCustomizer((current) => ({ ...current, quantity: event.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className={label}>Unit Price (₱)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      className={`${input} tabular-nums`}
                      value={
                        customizer.customPrice === ''
                          ? standardPrice.toFixed(2)
                          : customizer.customPrice
                      }
                      onChange={(event) =>
                        setCustomizer((current) => ({
                          ...current,
                          customPrice: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className={label}>Item note</label>
                  <input
                    maxLength={255}
                    className={input}
                    value={customizer.notes}
                    onChange={(event) =>
                      setCustomizer((current) => ({ ...current, notes: event.target.value }))
                    }
                    placeholder="Optional kitchen note"
                  />
                </div>
              </div>

              <div className="border-t border-stone-100 bg-white px-5 pt-3 pb-[calc(0.85rem+env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm active:bg-red-700"
                >
                  <span>
                    Add to Order —{' '}
                    {formatPeso(unitPrice * Math.max(1, Number(customizer.quantity) || 1))}
                  </span>
                  <Plus size={17} />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}