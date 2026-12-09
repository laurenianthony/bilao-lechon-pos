export function formatPeso(amount) {
  const value = Number(amount ?? 0)
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return ''
  // Parse date-only strings as local calendar dates to avoid timezone shifts.
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr)
  if (Number.isNaN(date.getTime())) return ''

  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', weekday: 'short',
  }).formatToParts(date).map(({ type, value }) => [type, value]))

  return `${parts.month} ${parts.day}, ${parts.year} (${parts.weekday})`
}

export function buildMessengerSummary(order) {
  const lines = [
    'ORDER DETAILS',
    `Customer: ${order.customer_name ?? order.customer?.name ?? ''}`,
    `CP No.: ${order.cp_no ?? order.customer?.cp_no ?? ''}`,
    `Location: ${order.location ?? ''}`,
    `Order Date: ${formatDisplayDate(order.order_date)}`,
  ]

  if (order.delivery_time) lines.push(`Delivery Time: ${order.delivery_time}`)
  lines.push('', 'Items:')

  for (const item of order.items ?? []) {
    const quantity = Number(item.quantity ?? 1)
    const label = `${quantity}x ${item.item_name ?? ''}${item.variant ? ` (${item.variant})` : ''}`
    lines.push(`• ${label}`)

    for (const dish of item.customized_dishes ?? []) {
      if (dish.original && dish.chosen && dish.original !== dish.chosen) {
        lines.push(`  Swapped: ${dish.original} -> ${dish.chosen}`)
      }
    }

    for (const addon of item.selected_addons ?? []) {
      lines.push(`  Add-on: ${addon.name} (${formatPeso(addon.price)})`)
    }

    lines.push(`  Item price: ${formatPeso(item.line_total ?? Number(item.custom_unit_price ?? 0) * quantity)}`)
  }

  const grandTotal = Math.max(0, Number(order.grand_total ?? 0))
  const downpayment = Math.min(grandTotal, Math.max(0, Number(order.downpayment ?? 0)))
  const balanceDue = Math.max(0, grandTotal - downpayment)

  lines.push('', `Subtotal: ${formatPeso(order.subtotal)}`)
  lines.push(`Delivery Fee: ${formatPeso(order.delivery_fee)}`)
  if (Number(order.discount_amount ?? 0) > 0) {
    lines.push(`Less Discount: -${formatPeso(order.discount_amount)}`)
  }
  lines.push(`Grand Total: ${formatPeso(grandTotal)}`)
  if (downpayment > 0) {
    lines.push(`Downpayment: -${formatPeso(downpayment)}`)
    lines.push(`Balance Due: ${formatPeso(balanceDue)}`)
  }
  lines.push(`Notes: ${order.notes?.trim() || 'None'}`)

  return lines.join('\n')
}