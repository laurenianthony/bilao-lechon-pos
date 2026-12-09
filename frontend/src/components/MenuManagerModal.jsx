import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { createMenuItem, deleteMenuItem, updateMenuItem } from '../api/client'
import { formatPeso } from '../utils/formatters'

const emptyForm = () => ({
  name: '', category: 'Bilao & Party Packages', pax_info: '', base_price: '', freebies: '',
  included_dishes: [], swap_options: [], variants: [], available_addons: [],
})

const fieldClass = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100'
const labelClass = 'mb-1 block text-xs font-semibold text-stone-600'

export default function MenuManagerModal({ isOpen, onClose, menuItems = [], onRefreshMenu }) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [activeTab, setActiveTab] = useState('list')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (isOpen) {
      setForm(emptyForm())
      setEditingId(null)
      setError('')
      setSuccess('')
      setActiveTab('list')
    }
  }, [isOpen])

  const filteredItems = useMemo(() => menuItems.filter((item) => {
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter
    const query = search.trim().toLocaleLowerCase()
    return matchesCategory && (!query || `${item.name} ${item.category} ${item.pax_info ?? ''}`.toLocaleLowerCase().includes(query))
  }), [categoryFilter, menuItems, search])

  if (!isOpen) return null

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  const editItem = (item) => {
    setActiveTab('edit')
    setEditingId(item.id)
    setForm({
      name: item.name ?? '',
      category: item.category ?? 'Bilao & Party Packages',
      pax_info: item.pax_info ?? '',
      base_price: String(item.base_price ?? ''),
      freebies: item.freebies ?? '',
      included_dishes: item.included_dishes ?? [],
      swap_options: item.swap_options ?? [],
      variants: item.variants ?? [],
      available_addons: item.available_addons ?? [],
    })
    setError('')
    setSuccess('')
  }

  const resetForm = () => {
    setForm(emptyForm())
    setEditingId(null)
    setError('')
    setSuccess('')
  }

  const saveItem = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSuccess('')
    const payload = {
      ...form,
      name: form.name.trim(),
      pax_info: form.pax_info.trim() || null,
      base_price: Number(form.base_price),
      freebies: form.freebies.trim() || null,
      included_dishes: form.included_dishes.map((dish) => dish.trim()).filter(Boolean),
      swap_options: form.swap_options.filter((row) => row.name.trim()).map((row) => ({ name: row.name.trim(), price_delta: Number(row.price_delta || 0) })),
      variants: form.variants.filter((row) => row.name.trim()).map((row) => ({ name: row.name.trim(), price_delta: Number(row.price_delta || 0) })),
      available_addons: form.available_addons.filter((row) => row.name.trim()).map((row) => ({ name: row.name.trim(), price: Number(row.price || 0) })),
    }

    try {
      if (editingId) await updateMenuItem(editingId, payload)
      else await createMenuItem(payload)
      await onRefreshMenu()
      setForm(emptyForm())
      setEditingId(null)
      setSuccess(editingId ? 'Menu item updated.' : 'Menu item created.')
      setActiveTab('list')
    } catch (saveError) {
      const validation = saveError?.response?.data?.errors
      setError(validation ? Object.values(validation).flat()[0] : saveError?.response?.data?.message || 'Could not save the menu item.')
    } finally {
      setBusy(false)
    }
  }

  const archiveItem = async (item) => {
    if (!window.confirm(`Archive ${item.name}? It will no longer appear in the order form.`)) return
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      await deleteMenuItem(item.id)
      await onRefreshMenu()
      if (editingId === item.id) resetForm()
      setSuccess('Menu item archived.')
    } catch {
      setError('Could not archive the menu item.')
    } finally {
      setBusy(false)
    }
  }

  const updateArrayItem = (field, index, value) => setForm((current) => ({
    ...current,
    [field]: current[field].map((item, itemIndex) => itemIndex === index ? value : item),
  }))
  const addArrayItem = (field, value) => setForm((current) => ({ ...current, [field]: [...current[field], value] }))
  const removeArrayItem = (field, index) => setForm((current) => ({ ...current, [field]: current[field].filter((_, itemIndex) => itemIndex !== index) }))

  const renderDishBuilder = () => (
    <div>
      <div className="mb-2 flex items-center justify-between"><p className="text-xs font-semibold text-stone-700">Included Dishes</p><button type="button" onClick={() => addArrayItem('included_dishes', '')} className="inline-flex items-center gap-1 text-xs font-semibold text-red-700"><Plus size={13} />Add dish</button></div>
      <div className="space-y-2">
        {form.included_dishes.map((dish, index) => <div key={index} className="flex gap-2"><input className={fieldClass} value={dish} onChange={(event) => updateArrayItem('included_dishes', index, event.target.value)} placeholder="Dish name" /><button type="button" onClick={() => removeArrayItem('included_dishes', index)} aria-label="Remove dish" className="px-2 text-rose-600"><X size={16} /></button></div>)}
      </div>
    </div>
  )

  const renderOptionBuilder = (field, title, valueKey) => (
    <div>
      <div className="mb-2 flex items-center justify-between"><p className="text-xs font-semibold text-stone-700">{title}</p><button type="button" onClick={() => addArrayItem(field, { name: '', [valueKey]: 0 })} className="inline-flex items-center gap-1 text-xs font-semibold text-red-700"><Plus size={13} />Add</button></div>
      <div className="space-y-2">
        {form[field].map((row, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_110px_30px] gap-2"><input className={fieldClass} value={row.name} onChange={(event) => updateArrayItem(field, index, { ...row, name: event.target.value })} placeholder="Name" /><input className={fieldClass} type="number" step="0.01" value={row[valueKey]} onChange={(event) => updateArrayItem(field, index, { ...row, [valueKey]: event.target.value })} aria-label={`${title} price adjustment`} /><button type="button" onClick={() => removeArrayItem(field, index)} aria-label={`Remove ${title}`} className="text-rose-600"><X size={16} /></button></div>)}
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="menu-manager-title" className="flex max-h-[96vh] w-full max-w-7xl flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-stone-50 shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4 sm:px-7"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-red-700">Menu administration</p><h2 id="menu-manager-title" className="mt-1 text-xl font-bold text-stone-900">Packages &amp; Lechon</h2></div><button type="button" onClick={onClose} aria-label="Close menu manager" className="grid size-10 place-items-center rounded-xl text-stone-500 hover:bg-stone-100"><X size={20} /></button></header>

        <div role="tablist" aria-label="Menu manager sections" className="flex gap-2 border-b border-stone-200 bg-white px-4 py-3 sm:px-6">
          <button type="button" role="tab" aria-selected={activeTab === 'list'} onClick={() => setActiveTab('list')} className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${activeTab === 'list' ? 'bg-red-50 text-red-700' : 'text-stone-500 hover:bg-stone-50'}`}>Packages &amp; Lechon List</button>
          <button type="button" role="tab" aria-selected={activeTab === 'edit'} onClick={() => setActiveTab('edit')} className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${activeTab === 'edit' ? 'bg-red-50 text-red-700' : 'text-stone-500 hover:bg-stone-50'}`}>{editingId ? 'Edit Item' : 'Add / Edit Item'}</button>
        </div>

        <div className="min-h-0 flex-1">
          <form onSubmit={saveItem} className={`${activeTab === 'edit' ? 'flex' : 'hidden'} h-full min-h-0 flex-col gap-4 overflow-y-auto p-4 sm:p-6`}>
            <div className="flex items-center justify-between gap-2"><h3 className="font-bold text-stone-900">{editingId ? 'Edit menu item' : 'Create menu item'}</h3>{editingId && <button type="button" onClick={resetForm} className="text-xs font-semibold text-stone-500 hover:text-stone-800">Cancel edit</button>}</div>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
            {success && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{success}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><label className={labelClass}>Name *</label><input required maxLength={255} className={fieldClass} value={form.name} onChange={(event) => setField('name', event.target.value)} placeholder="₱2,800 Set D or Lechon Baboy" /></div>
              <div><label className={labelClass}>Category *</label><select className={fieldClass} value={form.category} onChange={(event) => setField('category', event.target.value)}><option>Bilao &amp; Party Packages</option><option>Lechon</option></select></div>
              <div><label className={labelClass}>Pax / Size Info</label><input className={fieldClass} value={form.pax_info} onChange={(event) => setField('pax_info', event.target.value)} placeholder="Good for 30 persons" /></div>
              <div><label className={labelClass}>Base Price (₱) *</label><input required min="0" step="0.01" type="number" className={fieldClass} value={form.base_price} onChange={(event) => setField('base_price', event.target.value)} /></div>
              <div><label className={labelClass}>Freebies</label><input className={fieldClass} value={form.freebies} onChange={(event) => setField('freebies', event.target.value)} placeholder="Free drinks or dessert" /></div>
            </div>
            <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200/90">
              {renderDishBuilder()}
              {renderOptionBuilder('swap_options', 'Swap Options', 'price_delta')}
              {renderOptionBuilder('variants', 'Weight / Size Variants', 'price_delta')}
              {renderOptionBuilder('available_addons', 'Available Add-ons', 'price')}
            </div>
            <div className="flex gap-2"><button disabled={busy} type="submit" className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{busy && <LoaderCircle size={15} className="animate-spin" />}{editingId ? 'Save Changes' : 'Create Menu Item'}</button>{!editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600">Clear</button>}</div>
          </form>

          <div className={`${activeTab === 'list' ? 'block' : 'hidden'} h-full min-h-0 overflow-y-auto p-4 sm:p-6`}>
            {success && <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{success}</p>}
            <div className="mb-4 flex flex-wrap gap-2"><div className="relative min-w-48 flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search menu items" className={`${fieldClass} pl-9`} /></div><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={`${fieldClass} w-auto`}><option>All</option><option>Bilao &amp; Party Packages</option><option>Lechon</option></select></div>
            <div className="space-y-2">
              {filteredItems.length === 0 ? <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-stone-500">No menu items match your search.</p> : filteredItems.map((item) => (
                <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm">
                  <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-stone-900">{item.name}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.category === 'Lechon' ? 'bg-amber-50 text-amber-700' : 'bg-stone-100 text-stone-600'}`}>{item.category}</span></div><p className="mt-1 text-xs text-stone-500">{item.pax_info || 'No size info'} · <span className="tabular-nums">{formatPeso(item.base_price)}</span>{item.freebies ? ` · ${item.freebies}` : ''}</p></div>
                  <div className="flex gap-1"><button type="button" onClick={() => editItem(item)} aria-label={`Edit ${item.name}`} className="grid size-9 place-items-center rounded-lg text-stone-500 hover:bg-red-50 hover:text-red-700"><Pencil size={15} /></button><button type="button" disabled={busy} onClick={() => archiveItem(item)} aria-label={`Archive ${item.name}`} className="grid size-9 place-items-center rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"><Trash2 size={15} /></button></div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
