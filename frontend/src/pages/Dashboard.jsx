import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

const statusColors = {
  Open: 'badge-open', Resolved: 'badge-resolved',
  Pending: 'badge-pending', Escalated: 'badge-escalated',
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    api.getTickets()
      .then(setTickets)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = {
    open:      tickets.filter(t => t.status === 'Open').length,
    resolved:  tickets.filter(t => t.status === 'Resolved').length,
    payment:   tickets.filter(t => t.type === 'Payment').length,
    refund:    tickets.filter(t => t.type === 'Refund').length,
    technical: tickets.filter(t => t.type === 'Technical').length,
  }

  const statCards = [
    { label: 'Open Tickets',    value: stats.open,      color: 'blue'   },
    { label: 'Resolved Today',  value: stats.resolved,  color: 'green'  },
    { label: 'Payment Issues',  value: stats.payment,   color: 'orange' },
    { label: 'Refund Issues',   value: stats.refund,    color: 'purple' },
    { label: 'Technical Issues',value: stats.technical, color: 'red'    },
  ]

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Support Resolution Copilot</h1>
          <p>Welcome back, Agent</p>
        </div>
        <button id="new-ticket-btn" className="btn btn-primary" onClick={() => navigate('/create-ticket')}>
          + New Ticket
        </button>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        {statCards.map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-value">{loading ? '—' : s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Tickets */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Recent Tickets</div>
          <button className="btn btn-secondary btn-sm" id="view-all" onClick={() => navigate('/tickets')}>
            View All →
          </button>
        </div>

        {loading && <p style={{ color: '#999', fontSize: 13 }}>Loading tickets…</p>}
        {error   && <p style={{ color: '#e74c3c', fontSize: 13 }}>⚠ {error}</p>}
        {!loading && tickets.length === 0 && (
          <div className="empty-state">
            <h3>No tickets yet</h3>
            <p>Create the first ticket to get started</p>
          </div>
        )}

        {tickets.slice(0, 6).map(t => (
          <div
            key={t.id}
            className="ticket-item"
            id={`recent-${t.ticket_id?.toLowerCase()}`}
            onClick={() => navigate(`/tickets/${t.ticket_id}`)}
          >
            <div style={{ flex: 1 }}>
              <div className="ticket-item-id">#{t.ticket_id}</div>
              <div className="ticket-item-title">{t.subject}</div>
              <div className="ticket-item-meta">{t.customer_name} · {formatDate(t.created_at)}</div>
            </div>
            <span className={`badge ${statusColors[t.status] || 'badge-open'}`}>{t.status}</span>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header"><div className="card-title">Quick Actions</div></div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary"   id="q-create"    onClick={() => navigate('/create-ticket')}>+ Create Ticket</button>
          <button className="btn btn-secondary" id="q-queue"     onClick={() => navigate('/tickets')}>View Queue</button>
          <button className="btn btn-secondary" id="q-analytics" onClick={() => navigate('/analytics')}>Analytics</button>
        </div>
      </div>
    </div>
  )
}
