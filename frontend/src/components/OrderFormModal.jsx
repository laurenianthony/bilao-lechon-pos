import { useEffect, useMemo, useState } from 'react'
import { Check, LoaderCircle, Minus, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react'
import { fetchCustomers } from '../api/client'
import { formatPeso } from '../utils/formatters'

const FILTERS = ['All', 'Bilao & Party Packages', 'Lechon', 'Under ₱2,500', '₱2,500–₱4,000', '₱4,500+']
const EMPTY_CUSTOMIZER = { menuItemId: '', variant: '', swaps: {}, activeSwapIndex: null, addons: [], quantity: 1, customPrice: '', notes: '' }
const EMPTY_ORDER = (date) => ({ customerName: '', cpNo: '', location: '', orderDate: date, deliveryTime: '', status: 'Reserved', deliveryFee: '0', discountAmount: '0', downpayment: '0', notes: '', items: [] })
const input = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-400 focus:ring-2 focus:ring-red-100'
const label = 'mb-1.5 block text-xs font-semibold text-stone-600'

function hydrateOrder(order, date, menuItems, initialCustomer) {
  if (!order) return { ...EMPTY_ORDER(date), customerName: initialCustomer?.name ?? '', cpNo: initialCustomer?.cp_no ?? '', location: initialCustomer?.default_location ?? '' }
  return {
    customerName: order.customer_name ?? '', cpNo: order.cp_no ?? '', location: order.location ?? '',
    orderDate: typeof order.order_date === 'string' ? order.order_date.slice(0, 10) : date,
    deliveryTime: order.delivery_time ?? '', status: order.status ?? 'Reserved',
    deliveryFee: String(order.delivery_fee ?? 0), discountAmount: String(order.discount_amount ?? 0), downpayment: String(order.downpayment ?? 0), notes: order.notes ?? '',
    items: (order.items ?? []).map((item, index) => ({
      key: `edit-${item.id ?? index}`, menuItemId: item.menu_item_id ?? '', itemName: item.item_name,
      variant: item.variant ?? '', customizedDishes: item.customized_dishes ?? [], selectedAddons: item.selected_addons ?? [],
      quantity: Number(item.quantity ?? 1), baseUnitPrice: Number(item.base_unit_price ?? 0),
      customUnitPrice: Number(item.custom_unit_price ?? 0), notes: item.notes ?? '',
      menuItem: menuItems.find((candidate) => String(candidate.id) === String(item.menu_item_id)),
    })),
  }
}

export default function OrderFormModal({ isOpen, onClose, onSave, menuItems = [], defaultDate, editingOrder = null, initialCustomer = null }) {
  const [order, setOrder] = useState(() => hydrateOrder(editingOrder, defaultDate, menuItems, initialCustomer))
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
    const timer = setTimeout(() => fetchCustomers(order.customerName.trim()).then((customers) => {
      if (current) { setCustomerMatches(customers); setCustomerOpen(true) }
    }).catch(() => { if (current) setCustomerMatches([]) }), 300)
    return () => { current = false; clearTimeout(timer) }
  }, [isOpen, editingOrder, order.customerName])

  const visibleMenu = useMemo(() => menuItems.filter((item) => {
    const price = Number(item.base_price)
    const categoryMatch = filter === 'All' || filter === 'Under ₱2,500' || filter === '₱2,500–₱4,000' || filter === '₱4,500+'
      ? true : item.category === filter
    const priceMatch = filter === 'Under ₱2,500' ? price < 2500
      : filter === '₱2,500–₱4,000' ? price >= 2500 && price <= 4000
        : filter === '₱4,500+' ? price >= 4500 : true
    const haystack = [item.name, item.category, item.pax_info, ...(item.included_dishes ?? [])].join(' ').toLocaleLowerCase()
    const normalizedQuery = query.trim().toLocaleLowerCase().replace(/[₱,\s]/g, '')
    const normalizedPrice = String(item.base_price ?? '').toLocaleLowerCase().replace(/[₱,\s]/g, '')
    return categoryMatch && priceMatch && (!query.trim() || haystack.includes(query.trim().toLocaleLowerCase()) || normalizedPrice.includes(normalizedQuery))
  }), [filter, menuItems, query])

  const activeItem = menuItems.find((item) => String(item.id) === String(customizer.menuItemId))
  const chosenVariant = activeItem?.variants?.find((variant) => variant.name === customizer.variant)
  const chosenSwaps = (activeItem?.included_dishes ?? []).map((original, index) => {
    const chosen = customizer.swaps[index]
    return { original, chosen: chosen?.name ?? original, price_delta: Number(chosen?.price_delta ?? 0) }
  }).filter((dish) => dish.original !== dish.chosen)
  const chosenAddons = (activeItem?.available_addons ?? []).filter((addon) => customizer.addons.includes(addon.name))
  const standardPrice = Number(activeItem?.base_price ?? 0)
    + Number(chosenVariant?.price_delta ?? 0)
    + chosenSwaps.reduce((sum, swap) => sum + swap.price_delta, 0)
    + chosenAddons.reduce((sum, addon) => sum + Number(addon.price), 0)
  const unitPrice = customizer.customPrice === '' ? standardPrice : Number(customizer.customPrice)
  const subtotal = order.items.reduce((sum, item) => sum + Number(item.customUnitPrice) * Number(item.quantity), 0)
  const deliveryFee = Number(order.deliveryFee || 0)
  const discount = Number(order.discountAmount || 0)
  const grandTotal = Math.max(0, subtotal + deliveryFee - discount)
  const downpayment = Math.min(grandTotal, Math.max(0, Number(order.downpayment || 0)))
  const balanceDue = Math.max(0, grandTotal - downpayment)

  if (!isOpen) return null

  const setOrderField = (field, value) => setOrder((current) => ({ ...current, [field]: value }))

  const selectItem = (item) => {
    setCustomizer({ ...EMPTY_CUSTOMIZER, menuItemId: item.id, variant: item.variants?.[0]?.name ?? '' })
  }

  const updateDishSwap = (index, option) => {
    setCustomizer((current) => ({
      ...current,
      swaps: { ...current.swaps, [index]: option ? { name: option.name, price_delta: Number(option.price_delta) } : undefined },
      activeSwapIndex: null,
      customPrice: '',
    }))
  }

  const addItem = () => {
    if (!activeItem) return
    const configured = {
      key: `new-${Date.now()}-${Math.random()}`, menuItemId: activeItem.id, itemName: activeItem.name,
      variant: customizer.variant || null, customizedDishes: chosenSwaps, selectedAddons: chosenAddons,
      quantity: Math.max(1, Number(customizer.quantity) || 1), baseUnitPrice: Math.max(0, standardPrice),
      customUnitPrice: Math.max(0, unitPrice), notes: customizer.notes.trim(), menuItem: activeItem,
    }
    setOrder((current) => ({ ...current, items: [...current.items, configured] }))
    setCustomizer(EMPTY_CUSTOMIZER)
  }

  const updateCartItem = (key, changes) => setOrder((current) => ({ ...current, items: current.items.map((item) => item.key === key ? { ...item, ...changes } : item) }))

  const submit = async (event) => {
    event.preventDefault()
    if (order.items.length === 0) { setError('Add at least one item to the order.'); return }
    setSaving(true)
    setError('')
    const payload = {
      customer_name: order.customerName.trim(), cp_no: order.cpNo.trim(), location: order.location.trim(),
      order_date: order.orderDate, delivery_time: order.deliveryTime || null, status: order.status,
      delivery_fee: deliveryFee, discount_amount: discount, downpayment, notes: order.notes.trim() || null,
      items: order.items.map((item) => ({
        menu_item_id: item.menuItemId || null, item_name: item.itemName, variant: item.variant || null,
        customized_dishes: item.customizedDishes ?? [], selected_addons: item.selectedAddons ?? [],
        quantity: Number(item.quantity), base_unit_price: Number(item.baseUnitPrice),
        custom_unit_price: Number(item.customUnitPrice), notes: item.notes || null,
      })),
    }
    try { await onSave(payload); onClose() }
    catch (saveError) {
      const validation = saveError?.response?.data?.errors
      setError(validation ? Object.values(validation).flat()[0] : saveError?.response?.data?.message || 'Could not save this order. Please try again.')
    } finally { setSaving(false) }
  }

  const chooseCustomer = (customer) => {
    setOrder((current) => ({ ...current, customerName: customer.name ?? '', cpNo: customer.cp_no ?? '', location: customer.default_location ?? current.location }))
    setCustomerOpen(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="order-modal-title" className="relative flex h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-stone-50 shadow-2xl sm:h-[90vh] sm:rounded-3xl">
        <header className="flex shrink-0 items-center justify-between border-b border-stone-200 bg-white px-5 py-3.5 sm:px-6">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-red-700">Bilao · Lechon · Catering</p><h2 id="order-modal-title" className="mt-0.5 text-lg font-bold text-stone-900">{editingOrder ? 'Edit order' : 'Build an order'}</h2></div>
          <div className="mr-3 flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-600"><ShoppingBag size={14} />{order.items.length} items</div>
          <button type="button" onClick={onClose} aria-label="Close order form" className="absolute right-5 top-4 grid size-9 place-items-center rounded-xl text-stone-500 hover:bg-stone-100 sm:static"><X size={19} /></button>
        </header>

        <form onSubmit={submit} className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-1">
          <div className="min-h-0 overflow-y-auto border-b border-stone-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
            <div className="sticky top-0 z-10 -mx-1 bg-stone-50/95 px-1 pb-3 pt-1 backdrop-blur">
              <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search packages, dishes, or price…" className={`${input} pl-9`} /></div>
              <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                {FILTERS.map((itemFilter) => <button key={itemFilter} type="button" onClick={() => setFilter(itemFilter)} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${filter === itemFilter ? 'bg-red-600 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'}`}>{itemFilter}</button>)}
              </div>
            </div>

            {activeItem && (
              <section className="mb-4 rounded-2xl border border-red-100 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-red-700">Customize selection</p><h3 className="mt-1 font-bold text-stone-900">{activeItem.name}</h3><p className="mt-1 text-xs text-stone-500">Standard price <span className="font-bold tabular-nums text-stone-800">{formatPeso(standardPrice)}</span></p></div><button type="button" onClick={() => setCustomizer(EMPTY_CUSTOMIZER)} aria-label="Close item customizer" className="text-stone-400 hover:text-stone-700"><X size={17} /></button></div>
                {activeItem.freebies && <p className="mt-3 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">{activeItem.freebies}</p>}

                {activeItem.variants?.length > 0 && <div className="mt-4"><p className={label}>Weight / size</p><div className="flex flex-wrap gap-2">{activeItem.variants.map((variant) => {
                  const price = Number(activeItem.base_price) + Number(variant.price_delta ?? 0)
                  return <button key={variant.name} type="button" onClick={() => setCustomizer((current) => ({ ...current, variant: variant.name, customPrice: '' }))} className={`rounded-xl border px-3 py-2 text-xs font-semibold tabular-nums ${customizer.variant === variant.name ? 'border-red-600 bg-red-50 text-red-700' : 'border-stone-200 bg-white text-stone-600 hover:border-red-200'}`}>{variant.name} <span className="ml-1">{formatPeso(price)}</span></button>
                })}</div></div>}

                {activeItem.included_dishes?.length > 0 && <div className="mt-4"><p className={label}>Included dishes <span className="font-normal text-stone-400">· select a dish to swap</span></p><div className="flex flex-wrap gap-2">{activeItem.included_dishes.map((dish, index) => {
                  const swap = customizer.swaps[index]
                  const chosenName = swap?.name ?? dish
                  return <div key={`${dish}-${index}`} className="relative"><button type="button" onClick={() => setCustomizer((current) => ({ ...current, activeSwapIndex: current.activeSwapIndex === index ? null : index }))} className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold ${swap ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'}`}>{swap ? `${dish} → ${chosenName}` : dish}<span className="ml-1.5 text-[10px] font-bold text-red-600">{swap ? 'Change' : 'Swap'}</span></button>
                    {customizer.activeSwapIndex === index && <div className="absolute left-0 top-full z-20 mt-1 max-h-48 min-w-52 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl"><button type="button" onClick={() => updateDishSwap(index, null)} className="block w-full rounded-lg px-2.5 py-2 text-left text-xs text-stone-600 hover:bg-stone-50">Keep: {dish} (+₱0)</button>{(activeItem.swap_options ?? []).map((option, optionIndex) => <button key={`${option.name}-${optionIndex}`} type="button" onClick={() => updateDishSwap(index, option)} className="block w-full rounded-lg px-2.5 py-2 text-left text-xs text-stone-700 hover:bg-amber-50">{option.name} ({Number(option.price_delta) >= 0 ? '+' : '-'}{formatPeso(Math.abs(Number(option.price_delta)))})</button>)}</div>}
                  </div>
                })}</div></div>}

                {chosenSwaps.length > 0 && <div className="mt-3 space-y-1">{chosenSwaps.map((swap) => <p key={swap.original} className="text-[11px] font-medium text-amber-800">{swap.original} → {swap.chosen} <span className="tabular-nums">{swap.price_delta >= 0 ? '+' : '-'}{formatPeso(Math.abs(swap.price_delta))}</span></p>)}</div>}

                {activeItem.available_addons?.length > 0 && <div className="mt-4"><p className={label}>Add-ons</p><div className="flex flex-wrap gap-2">{activeItem.available_addons.map((addon) => {
                  const selected = customizer.addons.includes(addon.name)
                  return <button key={addon.name} type="button" onClick={() => setCustomizer((current) => ({ ...current, addons: selected ? current.addons.filter((name) => name !== addon.name) : [...current.addons, addon.name], customPrice: '' }))} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${selected ? 'border-red-200 bg-red-50 text-red-700' : 'border-stone-200 bg-white text-stone-600 hover:border-red-200'}`}>{selected && <Check size={12} />}{addon.name} +{formatPeso(addon.price)}</button>
                })}</div></div>}

                <div className="mt-4 grid gap-3 sm:grid-cols-[90px_130px_1fr]">
                  <div><label className={label}>Qty</label><input type="number" min="1" step="1" className={input} value={customizer.quantity} onChange={(event) => setCustomizer((current) => ({ ...current, quantity: event.target.value }))} /></div>
                  <div><label className={label}>Unit Price (₱)</label><input type="number" min="0" step="0.01" className={`${input} tabular-nums`} value={customizer.customPrice === '' ? standardPrice.toFixed(2) : customizer.customPrice} onChange={(event) => setCustomizer((current) => ({ ...current, customPrice: event.target.value }))} /></div>
                  <div><label className={label}>Item note</label><input maxLength={255} className={input} value={customizer.notes} onChange={(event) => setCustomizer((current) => ({ ...current, notes: event.target.value }))} placeholder="Optional kitchen note" /></div>
                </div>
                <button type="button" onClick={addItem} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700">Add to Order — {formatPeso(unitPrice)} <Plus size={16} /></button>
              </section>
            )}

            {visibleMenu.length === 0 ? <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-10 text-center"><p className="font-semibold text-stone-700">No matching menu items</p><p className="mt-1 text-xs text-stone-500">Try a different search or filter.</p></div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{visibleMenu.map((item) => {
              const selected = String(item.id) === String(customizer.menuItemId)
              return <button key={item.id} type="button" onClick={() => selectItem(item)} className={`flex min-h-36 flex-col items-start rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${selected ? 'border-red-400 ring-2 ring-red-100' : 'border-stone-200/90 hover:border-stone-300'}`}>
                <div className="flex w-full items-start justify-between gap-2"><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-wide ${item.category === 'Lechon' ? 'bg-amber-50 text-amber-700' : 'bg-stone-100 text-stone-600'}`}>{item.category === 'Lechon' ? 'Lechon' : 'Bilao package'}</span>{item.freebies && <span className="max-w-28 truncate rounded-full bg-amber-50 px-2 py-1 text-[9px] font-semibold text-amber-700">Freebie</span>}</div>
                <span className="mt-3 line-clamp-1 font-bold text-stone-900">{item.name}</span>
                <span className="mt-1 line-clamp-1 text-[11px] text-stone-500">{item.pax_info || (item.included_dishes ?? []).slice(0, 2).join(' · ') || 'Made to order'}</span>
                {item.included_dishes?.length > 0 && <span className="mt-1 line-clamp-1 text-[10px] text-stone-400">{item.included_dishes.slice(0, 3).join(' · ')}</span>}
                <span className="mt-auto pt-3 text-base font-bold tabular-nums text-stone-900">{formatPeso(item.base_price)}</span>
              </button>
            })}</div>}
          </div>

          <div className="flex min-h-0 flex-col bg-stone-100/70">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold text-stone-900">Customer &amp; delivery</h3><span className="text-[10px] font-medium text-stone-400">* Required</span></div>
                <div className="space-y-3">
                  <div className="relative"><label className={label} htmlFor="pos-customer">Customer Name *</label><input id="pos-customer" required maxLength={255} autoComplete="off" className={input} value={order.customerName} onChange={(event) => setOrderField('customerName', event.target.value)} onFocus={() => customerMatches.length && setCustomerOpen(true)} placeholder="Customer name" />
                    {customerOpen && customerMatches.length > 0 && <div className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-xl">{customerMatches.map((customer) => <button key={customer.id} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseCustomer(customer)} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-amber-50"><span className="flex items-center justify-between gap-2 text-xs"><b>{customer.name}</b><span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">Suki · {customer.orders_count ?? 0} orders</span></span><span className="mt-1 block truncate text-[10px] text-stone-500">{customer.cp_no} · {customer.default_location}</span></button>)}</div>}
                  </div>
                  <div className="grid grid-cols-2 gap-2"><div><label className={label} htmlFor="pos-phone">CP No. *</label><input id="pos-phone" required maxLength={30} className={input} value={order.cpNo} onChange={(event) => setOrderField('cpNo', event.target.value)} /></div><div><label className={label} htmlFor="pos-status">Status</label><select id="pos-status" className={input} value={order.status} onChange={(event) => setOrderField('status', event.target.value)}>{['Reserved', 'Preparing', 'Completed', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}</select></div></div>
                  <div><label className={label} htmlFor="pos-location">Delivery / Pickup Location *</label><input id="pos-location" required maxLength={255} className={input} value={order.location} onChange={(event) => setOrderField('location', event.target.value)} placeholder="Address or pickup" /></div>
                  <div className="grid grid-cols-2 gap-2"><div><label className={label} htmlFor="pos-date">Order Date *</label><input id="pos-date" required type="date" className={input} value={order.orderDate} onChange={(event) => setOrderField('orderDate', event.target.value)} /></div><div><label className={label} htmlFor="pos-time">Delivery Time</label><input id="pos-time" className={input} value={order.deliveryTime} onChange={(event) => setOrderField('deliveryTime', event.target.value)} placeholder="11:30 AM" /></div></div>
                </div>
              </section>

              <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold text-stone-900">Order cart</h3><span className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-semibold text-stone-600">{order.items.length} items</span></div>
                {order.items.length === 0 ? <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-7 text-center"><ShoppingBag className="mx-auto text-stone-300" size={22} /><p className="mt-2 text-xs font-semibold text-stone-600">Your cart is waiting</p><p className="mt-1 text-[10px] text-stone-400">Choose a package from the menu.</p></div> : <div className="space-y-3">{order.items.map((item) => {
                  const saved = Math.max(0, Number(item.baseUnitPrice) - Number(item.customUnitPrice))
                  return <article key={item.key} className="rounded-xl border border-stone-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs font-bold text-stone-900">{item.itemName}{item.variant && <span className="ml-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">{item.variant}</span>}</p>{item.customizedDishes?.map((dish, index) => <p key={`${dish.original}-${index}`} className="mt-1 text-[10px] text-amber-800">{dish.original} → {dish.chosen}</p>)}{item.selectedAddons?.length > 0 && <p className="mt-1 text-[10px] text-stone-500">+ {item.selectedAddons.map((addon) => addon.name).join(', ')}</p>}</div><button type="button" onClick={() => setOrder((current) => ({ ...current, items: current.items.filter((candidate) => candidate.key !== item.key) }))} aria-label="Remove item" className="text-stone-400 hover:text-red-600"><Trash2 size={15} /></button></div>
                    <div className="mt-3 flex items-end justify-between gap-2"><div><label className="mb-1 block text-[9px] font-semibold text-stone-500">Price (₱)</label><input type="number" min="0" step="0.01" value={item.customUnitPrice} onChange={(event) => updateCartItem(item.key, { customUnitPrice: Number(event.target.value) })} className="w-28 rounded-lg border border-stone-200 px-2 py-1.5 text-xs tabular-nums outline-none focus:border-red-400" />{saved > 0 && <p className="mt-1 text-[9px] text-emerald-700"><span className="text-stone-400 line-through">{formatPeso(item.baseUnitPrice)}</span> · Saved {formatPeso(saved)}</p>}</div><div className="flex items-center gap-2"><div className="flex items-center rounded-lg border border-stone-200 bg-stone-50"><button type="button" aria-label="Decrease quantity" onClick={() => updateCartItem(item.key, { quantity: Math.max(1, Number(item.quantity) - 1) })} className="grid size-7 place-items-center text-stone-600"><Minus size={12} /></button><span className="min-w-6 text-center text-xs font-bold tabular-nums">{item.quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => updateCartItem(item.key, { quantity: Number(item.quantity) + 1 })} className="grid size-7 place-items-center text-stone-600"><Plus size={12} /></button></div><span className="min-w-20 text-right text-xs font-bold tabular-nums text-stone-900">{formatPeso(item.customUnitPrice * item.quantity)}</span></div></div>
                    {item.notes && <p className="mt-2 text-[10px] italic text-stone-500">{item.notes}</p>}
                  </article>
                })}</div>}
              </section>

              <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-2 gap-2"><div><label className={label} htmlFor="pos-delivery-fee">Delivery Fee (₱)</label><input id="pos-delivery-fee" min="0" type="number" step="0.01" className={`${input} tabular-nums`} value={order.deliveryFee} onChange={(event) => setOrderField('deliveryFee', event.target.value)} /></div><div><label className={label} htmlFor="pos-discount">Less Discount (₱)</label><input id="pos-discount" min="0" type="number" step="0.01" className={`${input} tabular-nums`} value={order.discountAmount} onChange={(event) => setOrderField('discountAmount', event.target.value)} /></div></div>
                <div className="mt-3"><label className={label} htmlFor="pos-downpayment">Downpayment (₱)</label><input id="pos-downpayment" min="0" max={grandTotal} type="number" step="0.01" className={`${input} tabular-nums`} value={order.downpayment} onChange={(event) => setOrderField('downpayment', event.target.value)} /></div>
                <label className={`${label} mt-3`} htmlFor="pos-notes">Order Notes</label><textarea id="pos-notes" rows="2" className={`${input} resize-y`} value={order.notes} onChange={(event) => setOrderField('notes', event.target.value)} placeholder="Special instructions" />
                <div className="mt-3 space-y-1.5 border-t border-stone-100 pt-3 text-xs"><div className="flex justify-between text-stone-500"><span>Subtotal</span><span className="tabular-nums">{formatPeso(subtotal)}</span></div><div className="flex justify-between text-stone-500"><span>Delivery Fee</span><span className="tabular-nums">+{formatPeso(deliveryFee)}</span></div><div className={`flex justify-between ${discount > 0 ? 'font-semibold text-emerald-700' : 'text-stone-500'}`}><span>Less Discount</span><span className="tabular-nums">-{formatPeso(discount)}</span></div><div className="flex items-baseline justify-between border-t border-stone-100 pt-2 text-sm font-bold text-stone-900"><span>Grand Total</span><span className="text-xl tabular-nums text-red-700">{formatPeso(grandTotal)}</span></div><div className="flex justify-between text-amber-800"><span>Downpayment</span><span className="font-semibold tabular-nums">-{formatPeso(downpayment)}</span></div><div className="flex items-baseline justify-between border-t border-stone-100 pt-2 text-sm font-bold text-stone-900"><span>Balance Due</span><span className="text-base tabular-nums text-stone-900">{formatPeso(balanceDue)}</span></div></div>
              </section>
              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            </div>
            <footer className="shrink-0 border-t border-stone-200 bg-white p-4 sm:px-5"><button type="submit" disabled={saving || order.items.length === 0} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{saving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}{saving ? 'Saving order…' : editingOrder ? 'Save Changes' : 'Save Order'}</button></footer>
          </div>
        </form>
      </section>
    </div>
  )
}