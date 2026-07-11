import React from 'react'

const typeMap = {
  open: 'badge-open',
  resolved: 'badge-resolved',
  pending: 'badge-pending',
  escalated: 'badge-escalated',
  Payment: 'badge-payment',
  Refund: 'badge-refund',
  Order: 'badge-order',
  Technical: 'badge-technical',
  Account: 'badge-account',
}

export default function StatusBadge({ status, type }) {
  const label = status || type
  const cls = typeMap[label] || 'badge-open'
  return (
    <span className={`badge ${cls}`}>
      {label}
    </span>
  )
}
