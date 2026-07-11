import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function SimilarTickets({ tickets }) {
  const navigate = useNavigate()

  if (!tickets || tickets.length === 0) return null

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">🔗 Similar Tickets</div>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Found via vector similarity
        </span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {tickets.map((tid) => (
          <button
            key={tid}
            id={`similar-ticket-${tid.toLowerCase()}`}
            className="similar-ticket-chip"
            onClick={() => navigate(`/tickets/${tid}`)}
          >
            🎫 #{tid}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
        These tickets had similar symptoms and may have useful resolution context.
      </div>
    </div>
  )
}
