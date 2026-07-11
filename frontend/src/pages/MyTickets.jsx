import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

const statusColors = {
  Open: 'badge-open', Resolved: 'badge-resolved',
  Pending: 'badge-pending', Escalated: 'badge-escalated',
}
const typeColors = {
  Payment: 'badge-payment', Refund: 'badge-refund',
  Order: 'badge-order', Technical: 'badge-technical', Account: 'badge-account',
}

function timeAgo(iso) {
  const sec = (Date.now() - new Date(iso)) / 1000
  if (sec < 3600)  return `${Math.floor(sec / 60)}m ago`
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`
  return `${Math.floor(sec / 86400)}d ago`
}

export default function MyTickets() {
  const navigate            = useNavigate()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    api.getTickets()
      .then(setTickets)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>My Tickets</h1>
          <p>{loading ? '…' : `${tickets.length} ticket(s) submitted`}</p>
        </div>
        <button id="new-ticket-btn" className="btn btn-primary" onClick={() => navigate('/create-ticket')}>
          + New Ticket
        </button>
      </div>

      {error && <p style={{ color: '#e74c3c', marginBottom: 16 }}>⚠ {error}</p>}

      {!loading && tickets.length === 0 && (
        <div className="card">
          <div className="empty-state">
            <div style={{ fontSize: 40, marginBottom: 12 }}>🎫</div>
            <h3>No tickets yet</h3>
            <p>Create a ticket to report an issue</p>
            <button className="btn btn-primary" style={{ marginTop: 14 }}
              onClick={() => navigate('/create-ticket')}>
              + Create Your First Ticket
            </button>
          </div>
        </div>
      )}

      {tickets.map(t => {
        const hasReply = t.messages?.length > 0
        return (
          <div
            key={t.id}
            id={`my-ticket-${t.ticket_id?.toLowerCase()}`}
            className="card"
            style={{ cursor: 'pointer', marginBottom: 12 }}
            onClick={() => navigate(`/my-tickets/${t.ticket_id}`)}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontWeight: 'bold', color: '#2980b9', fontSize: 13 }}>
                    #{t.ticket_id}
                  </span>
                  <span className={`badge ${typeColors[t.type] || ''}`}>{t.type}</span>
                  <span className={`badge ${statusColors[t.status] || ''}`}>{t.status}</span>
                  {hasReply && (
                    <span style={{
                      background: '#d5f5e3', color: '#1e8449',
                      fontSize: 10, fontWeight: 'bold', padding: '2px 8px', borderRadius: 10,
                    }}>
                      💬 Agent Replied
                    </span>
                  )}
                </div>
                <div style={{ fontWeight: '600', fontSize: 14, color: '#2c3e50', marginBottom: 4 }}>
                  {t.subject}
                </div>
                <div style={{ fontSize: 12, color: '#999' }}>
                  {t.type} · {timeAgo(t.created_at)}
                  {hasReply && ` · ${t.messages.length} message(s) from support`}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                {hasReply ? (
                  <div style={{
                    background: '#ebf5fb', border: '1px solid #bee3f8',
                    borderRadius: 4, padding: '8px 12px', fontSize: 12, color: '#1a5276',
                    maxWidth: 220, textAlign: 'left',
                  }}>
                    <div style={{ fontWeight: 'bold', marginBottom: 4 }}>📨 Latest reply:</div>
                    <div style={{
                      overflow: 'hidden', textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap', maxWidth: 200,
                    }}>
                      {t.messages[t.messages.length - 1].message}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#aaa', fontStyle: 'italic' }}>
                    Awaiting agent reply…
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
