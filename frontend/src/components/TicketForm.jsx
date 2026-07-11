// TicketForm is the base wrapper — specific forms are in PaymentIssueForm, RefundIssueForm, etc.
import React from 'react'

export default function TicketForm({ children }) {
  return (
    <div className="ticket-form-wrapper">
      {children}
    </div>
  )
}
