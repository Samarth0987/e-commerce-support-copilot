import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../services/api'

const statusColors = {
  Open: 'badge-open', Resolved: 'badge-resolved',
  Pending: 'badge-pending', Escalated: 'badge-escalated',
}
const typeColors = {
  Payment: 'badge-payment', Refund: 'badge-refund',
  Order: 'badge-order', Technical: 'badge-technical', Account: 'badge-account',
}
const statusMsg = {
  Open:      '🕐 Your ticket is open and awaiting agent review.',
  Pending:   '💬 An agent has replied. Check the message below.',
  Resolved:  '✅ This ticket has been resolved. Hope your issue is fixed!',
  Escalated: '⬆️ Your ticket has been escalated to a senior team.',
  Rejected:  '❌ This ticket was rejected. Please contact support if needed.',
}

function formatTime(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function MyTicketDetail() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const [ticket,  setTicket]  = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    api.getTicket(id)
      .then(setTicket)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <p style={{ padding: 24, color: '#999' }}>Loading ticket…</p>
  if (error)   return <p style={{ padding: 24, color: '#e74c3c' }}>⚠ {error}</p>
  if (!ticket) return (
    <div style={{ textAlign: 'center', marginTop: 60 }}>
      <div style={{ fontSize: 36 }}>🎫</div>
      <h3>Ticket not found</h3>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/my-tickets')}>
        ← My Tickets
      </button>
    </div>
  )

  const messages = ticket.messages || []

  return (
    <div style={{ maxWidth: 720 }}>
      {/* Back */}
      <button id="back-btn" className="btn btn-secondary btn-sm"
        onClick={() => navigate('/my-tickets')} style={{ marginBottom: 16 }}>
        ← Back to My Tickets
      </button>

      {/* Status Banner */}
      <div style={{
        background: ticket.status === 'Resolved' ? '#d5f5e3' :
                    ticket.status === 'Pending'  ? '#ebf5fb' :
                    ticket.status === 'Escalated'? '#fef5e7' : '#f2f3f4',
        border: `1px solid ${ticket.status === 'Resolved' ? '#a9dfbf' :
                              ticket.status === 'Pending'  ? '#bee3f8' :
                              ticket.status === 'Escalated'? '#fad7a0' : '#ddd'}`,
        borderRadius: 6, padding: '12px 16px', marginBottom: 16,
        fontSize: 13, fontWeight: '500',
        color: ticket.status === 'Resolved' ? '#1e8449' :
               ticket.status === 'Pending'  ? '#1a5276' :
               ticket.status === 'Escalated'? '#7d6608' : '#555',
      }}>
        {statusMsg[ticket.status] || ''}
      </div>

      {/* Ticket Info */}
      <div className="card">
        <div className="card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontWeight: 'bold', color: '#2980b9', fontSize: 14 }}>
                #{ticket.ticket_id}
              </span>
              <span className={`badge ${typeColors[ticket.type] || ''}`}>{ticket.type}</span>
              <span className={`badge ${statusColors[ticket.status] || ''}`}>{ticket.status}</span>
              <span style={{
                fontSize: 11, padding: '1px 8px', borderRadius: 10, fontWeight: 600,
                color: ticket.priority === 'High' ? '#922b21' :
                       ticket.priority === 'Low'  ? '#1e8449' : '#7d6608',
                background: ticket.priority === 'High' ? '#fadbd8' :
                            ticket.priority === 'Low'  ? '#d5f5e3' : '#fef9e7',
              }}>
                {ticket.priority} Priority
              </span>
            </div>
            <div style={{ fontWeight: 'bold', fontSize: 16, color: '#2c3e50' }}>
              {ticket.subject}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
          {ticket.payment_id && (
            <div><div className="detail-label">Payment ID</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', color: '#2980b9' }}>{ticket.payment_id}</div>
            </div>
          )}
          {ticket.order_id && (
            <div><div className="detail-label">Order ID</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', color: '#2980b9' }}>{ticket.order_id}</div>
            </div>
          )}
          {ticket.refund_id && (
            <div><div className="detail-label">Refund ID</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', color: '#2980b9' }}>{ticket.refund_id}</div>
            </div>
          )}
          <div><div className="detail-label">Submitted</div>
            <div className="detail-value">{formatTime(ticket.created_at)}</div>
          </div>
        </div>

        <div>
          <div className="detail-label" style={{ marginBottom: 6 }}>Your Description</div>
          <div style={{
            background: '#f9f9f9', border: '1px solid #eee', borderRadius: 4,
            padding: '12px 14px', fontSize: 13.5, lineHeight: 1.7, color: '#444',
          }}>
            {ticket.description}
          </div>
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">💬 Support Conversation</div>
          <span style={{ fontSize: 12, color: '#999' }}>
            {messages.length === 0 ? 'No replies yet' : `${messages.length} message(s)`}
          </span>
        </div>

        {/* Customer's original message */}
        <div style={{
          display: 'flex', gap: 12, marginBottom: 16, paddingBottom: 16,
          borderBottom: '1px solid #eee',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', background: '#d6eaf8',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, flexShrink: 0,
          }}>👤</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontWeight: 'bold', fontSize: 13, color: '#2c3e50' }}>
                You
              </span>
              <span style={{ fontSize: 11, color: '#999' }}>{formatTime(ticket.created_at)}</span>
            </div>
            <div style={{
              background: '#f0f8ff', border: '1px solid #d6eaf8',
              borderRadius: 6, padding: '10px 14px', fontSize: 13.5,
              color: '#444', lineHeight: 1.6,
            }}>
              {ticket.description}
            </div>
          </div>
        </div>

        {/* Agent messages */}
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px 0', color: '#aaa', fontSize: 13 }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>⏳</div>
            Our support team will respond shortly. You'll see their reply here.
          </div>
        ) : (
          messages.map(msg => (
            <div key={msg.id} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', background: '#d5f5e3',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, flexShrink: 0,
              }}>🧑‍💼</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontWeight: 'bold', fontSize: 13, color: '#2c3e50' }}>
                    {msg.sender_username}
                  </span>
                  <span style={{
                    fontSize: 10, fontWeight: 'bold', padding: '1px 6px',
                    background: '#d5f5e3', color: '#1e8449', borderRadius: 10,
                  }}>AGENT</span>
                  <span style={{ fontSize: 11, color: '#999' }}>{formatTime(msg.sent_at)}</span>
                </div>
                <div style={{
                  background: '#eafaf1', border: '1px solid #a9dfbf',
                  borderRadius: 6, padding: '10px 14px', fontSize: 13.5,
                  color: '#1e3a2f', lineHeight: 1.7,
                }}>
                  {msg.message}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Suggested Resolution (visible to user too) */}
      {ticket.suggested_resolution && (
        <div className="resolution-box">
          <div className="res-label">🤖 AI Suggested Resolution</div>
          <div className="res-text">{ticket.suggested_resolution}</div>
        </div>
      )}
    </div>
  )
}
