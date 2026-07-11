import React, { useEffect, useState, useCallback } from 'react'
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

function formatTime(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

// ─── AI Investigation Panel ───────────────────────────────────────────────────
function AIPanel({ ticket }) {
  const [progress, setProgress] = useState(0)
  const [done, setDone]         = useState(false)

  useEffect(() => {
    setProgress(0); setDone(false)
    const iv = setInterval(() => {
      setProgress(p => { if (p >= 100) { clearInterval(iv); setDone(true); return 100 } return p + 3 })
    }, 40)
    return () => clearInterval(iv)
  }, [ticket.ticket_id])

  const f = ticket.ai_findings || {}
  const rows = buildRows(ticket, f)

  return (
    <div className="ai-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div className="ai-label" style={{ margin: 0 }}>🤖 AI Investigation</div>
        {done && <span style={{ fontSize: 11, color: '#27ae60', fontWeight: 'bold' }}>✓ Complete</span>}
      </div>
      {!done ? (
        <>
          <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>
            {progress < 35 ? '🔍 Querying database records…' : progress < 70 ? '🔗 Cross-referencing logs…' : '✨ Generating resolution…'}
          </div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
        </>
      ) : (
        <div>
          {rows.map((r, i) => <div key={i} className={`ai-row ${r.cls}`}>{r.text}</div>)}
        </div>
      )}
    </div>
  )
}

function buildRows(ticket, f) {
  if (ticket.type === 'Payment') return [
    { cls: f.paymentFound ? 'ok' : 'error', text: `Payment: ${f.paymentFound ? `✓ Found — ${ticket.payment_id}` : '✗ Not Found'}` },
    { cls: f.paymentStatus === 'SUCCESS' ? 'ok' : 'warn', text: `Status: ${f.paymentStatus} · ${f.amount} via ${f.gateway}` },
    { cls: f.orderCreated ? 'ok' : 'error', text: `Order: ${f.orderCreated ? '✓ Created' : `✗ NOT CREATED — ${f.failureReason}`}` },
  ]
  if (ticket.type === 'Refund') return [
    { cls: f.refundInitiated ? 'ok' : 'error', text: `Refund: ${f.refundInitiated ? `✓ Initiated — ${ticket.refund_id || 'ID'}` : '✗ Not found'}` },
    { cls: 'warn', text: `Status: ${f.refundStatus} · Est. date: ${f.estimatedDate}` },
    { cls: 'info', text: `Bank: ${f.bankName}` },
  ]
  if (ticket.type === 'Technical') return [
    { cls: f.couponExists ? 'ok' : 'error', text: `Coupon: ${f.couponExists ? `✓ Found, Status: ${f.couponStatus}` : '✗ Not found'}` },
    { cls: 'warn', text: `Root cause: ${f.issueType} — ${f.affectedUsers} users affected` },
  ]
  if (ticket.type === 'Order') return [
    { cls: f.orderFound ? 'ok' : 'error', text: `Order: ${f.orderFound ? `✓ Found, Status: ${f.orderStatus}` : '✗ Not found'}` },
    { cls: 'error', text: `Mismatch — Ordered: ${f.itemOrdered} | Delivered: ${f.itemDelivered}` },
    { cls: 'warn', text: `Warehouse error: ${f.warehouseError ? 'Confirmed' : 'None'}` },
  ]
  return [{ cls: 'info', text: ticket.ai_summary || 'Analysis complete.' }]
}

// ─── Agent Reply Panel ────────────────────────────────────────────────────────
function ReplyPanel({ ticket, onMessageSent }) {
  const [message,  setMessage]  = useState('')
  const [loading,  setLoading]  = useState(false)
  const [aiLoading,setAiLoading]= useState(false)
  const [sent,     setSent]     = useState(false)
  const [error,    setError]    = useState('')

  const generateAIReply = async () => {
    setAiLoading(true)
    setError('')
    try {
      const res = await api.getSuggestedReply(ticket.ticket_id)
      setMessage(res.suggested_reply)
    } catch (e) {
      setError('Could not generate AI reply: ' + e.message)
    } finally {
      setAiLoading(false)
    }
  }

  const handleSend = async () => {
    if (!message.trim()) { setError('Message cannot be empty'); return }
    setLoading(true); setError('')
    try {
      const msg = await api.sendMessage(ticket.ticket_id, message)
      setSent(true)
      setMessage('')
      onMessageSent(msg)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (sent) return (
    <div style={{ textAlign: 'center', padding: '16px 0', color: '#27ae60', fontWeight: 'bold', fontSize: 13 }}>
      ✓ Reply sent to customer!
      <button className="btn btn-secondary btn-sm" style={{ marginLeft: 12, fontWeight: 'normal' }}
        onClick={() => setSent(false)}>
        Send Another
      </button>
    </div>
  )

  return (
    <div>
      {/* AI fill button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ fontSize: 12, color: '#777' }}>
          Write your reply or generate one with AI ↓
        </div>
        <button
          id="ai-generate-reply"
          className="btn btn-secondary btn-sm"
          onClick={generateAIReply}
          disabled={aiLoading}
          style={{ fontSize: 12 }}
        >
          {aiLoading ? '⟳ Generating…' : '✨ Generate AI Reply'}
        </button>
      </div>

      {/* Pre-fill hint */}
      {!message && ticket.suggested_resolution && (
        <div
          onClick={() => setMessage(`Based on our AI investigation, the suggested action is: ${ticket.suggested_resolution}. We are processing this now and will update you shortly.`)}
          style={{
            background: '#f9f9f9', border: '1px dashed #ccc', borderRadius: 4,
            padding: '8px 12px', marginBottom: 8, fontSize: 12, color: '#888',
            cursor: 'pointer',
          }}
        >
          💡 Quick fill: <em>use AI suggested resolution</em> → click to paste
        </div>
      )}

      <textarea
        id="reply-textarea"
        className="form-textarea"
        rows={5}
        placeholder="Type your reply to the customer here…"
        value={message}
        onChange={e => { setMessage(e.target.value); setError('') }}
        style={{ fontFamily: 'Arial, sans-serif', lineHeight: 1.6 }}
      />

      {error && <div style={{ color: '#e74c3c', fontSize: 12, marginTop: 4 }}>⚠ {error}</div>}

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button
          id="send-reply-btn"
          className="btn btn-primary"
          onClick={handleSend}
          disabled={loading || !message.trim()}
          style={{ flex: 1, justifyContent: 'center' }}
        >
          {loading ? '⟳ Sending…' : '📨 Send Reply to Customer'}
        </button>
        {message && (
          <button className="btn btn-secondary" onClick={() => setMessage('')}>Clear</button>
        )}
      </div>
    </div>
  )
}

// ─── Message Thread ───────────────────────────────────────────────────────────
function MessageThread({ messages, customerName }) {
  if (messages.length === 0) return (
    <div style={{ textAlign: 'center', padding: '14px 0', color: '#aaa', fontSize: 13, fontStyle: 'italic' }}>
      No replies sent yet
    </div>
  )

  return (
    <div>
      {messages.map(msg => (
        <div key={msg.id} style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
            background: '#d5f5e3', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 14,
          }}>🧑‍💼</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontWeight: 'bold', fontSize: 12.5, color: '#2c3e50' }}>
                {msg.sender_username}
              </span>
              <span style={{ fontSize: 10, padding: '1px 6px', background: '#d5f5e3', color: '#1e8449', borderRadius: 10, fontWeight: 600 }}>
                AGENT
              </span>
              <span style={{ fontSize: 11, color: '#aaa' }}>{formatTime(msg.sent_at)}</span>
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
      ))}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TicketDetails() {
  const { id }   = useParams()
  const navigate = useNavigate()

  const [ticket,     setTicket]    = useState(null)
  const [loading,    setLoading]   = useState(true)
  const [error,      setError]     = useState('')
  const [messages,   setMessages]  = useState([])
  const [actLoading, setActLoading]= useState(false)
  const [actDone,    setActDone]   = useState(null)

  useEffect(() => {
    api.getTicket(id)
      .then(t => { setTicket(t); setMessages(t.messages || []) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  const handleAction = async (status) => {
    setActLoading(true)
    try {
      const updated = await api.updateTicket(id, status)
      setTicket(updated)
      setActDone(status)
    } catch (e) {
      setError(e.message)
    } finally {
      setActLoading(false)
    }
  }

  const handleMessageSent = (msg) => {
    setMessages(prev => [...prev, msg])
    // Update ticket status locally if it changed
    if (ticket?.status === 'Open') {
      setTicket(prev => ({ ...prev, status: 'Pending' }))
    }
  }

  if (loading) return <p style={{ color: '#999' }}>Loading ticket…</p>
  if (error)   return <p style={{ color: '#e74c3c' }}>⚠ {error}</p>
  if (!ticket) return (
    <div style={{ textAlign: 'center', marginTop: 60 }}>
      <div style={{ fontSize: 36 }}>🎫</div>
      <h3>Ticket not found</h3>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/tickets')}>
        ← Queue
      </button>
    </div>
  )

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button id="back-btn" className="btn btn-secondary btn-sm" onClick={() => navigate('/tickets')}>← Back</button>
          <div>
            <h1>Ticket #{ticket.ticket_id}</h1>
            <p>{ticket.customer_name} · {ticket.customer_email}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className={`badge ${statusColors[ticket.status] || ''}`}>{ticket.status}</span>
          <span className={`badge ${typeColors[ticket.type]   || ''}`}>{ticket.type}</span>
          <span style={{
            fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 10,
            color:      ticket.priority === 'High' ? '#922b21' : ticket.priority === 'Low' ? '#1e8449' : '#7d6608',
            background: ticket.priority === 'High' ? '#fadbd8' : ticket.priority === 'Low' ? '#d5f5e3' : '#fef9e7',
          }}>{ticket.priority} Priority</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: 16 }}>
        {/* LEFT column */}
        <div>
          {/* Issue Details */}
          <div className="card">
            <div className="card-header"><div className="card-title">📋 Issue Details</div></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div><div className="detail-label">Type</div><div className="detail-value">{ticket.type} Issue</div></div>
              <div><div className="detail-label">Status</div>
                <div><span className={`badge ${statusColors[ticket.status] || ''}`}>{ticket.status}</span></div>
              </div>
              {ticket.payment_id && <div>
                <div className="detail-label">Payment ID</div>
                <div className="detail-value" style={{ fontFamily: 'monospace', color: '#2980b9' }}>{ticket.payment_id}</div>
              </div>}
              {ticket.order_id && <div>
                <div className="detail-label">Order ID</div>
                <div className="detail-value" style={{ fontFamily: 'monospace', color: '#2980b9' }}>{ticket.order_id}</div>
              </div>}
              {ticket.refund_id && <div>
                <div className="detail-label">Refund ID</div>
                <div className="detail-value" style={{ fontFamily: 'monospace', color: '#2980b9' }}>{ticket.refund_id}</div>
              </div>}
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Description</div>
                <div style={{
                  background: '#f9f9f9', border: '1px solid #eee', borderRadius: 4,
                  padding: '10px 12px', lineHeight: 1.7, fontSize: 13.5, marginTop: 4,
                }}>{ticket.description}</div>
              </div>
            </div>
          </div>

          {/* AI Investigation */}
          {ticket.ai_findings && <AIPanel ticket={ticket} />}

          {/* AI Summary */}
          {ticket.ai_summary && (
            <div className="card">
              <div className="card-header"><div className="card-title">🧠 AI Analysis</div></div>
              <p style={{
                fontSize: 13.5, lineHeight: 1.7, color: '#444',
                borderLeft: '3px solid #3498db', paddingLeft: 12, margin: 0,
              }}>
                {ticket.ai_summary}
              </p>
            </div>
          )}

          {/* Sources Used by AI (RAG) */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">📚 Knowledge Base Sources Used</div>
              <span style={{ fontSize: 11, color: '#999' }}>Retrieved by semantic search</span>
            </div>
            {ticket.sources_used?.length > 0 ? (
              <div>
                {ticket.sources_used.map((src, i) => {
                  const typeStyle = {
                    faq:      { bg: '#ebf5fb', color: '#1a5276', border: '#bee3f8', label: 'FAQ' },
                    product:  { bg: '#e8f8f5', color: '#1e8449', border: '#a9dfbf', label: 'Product Doc' },
                    resolved: { bg: '#f9f0ff', color: '#6c3483', border: '#d7bde2', label: 'Past Ticket' },
                  }[src.doc_type] || { bg: '#f0f0f0', color: '#555', border: '#ccc', label: 'Document' }
                  return (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '8px 0', borderBottom: '1px solid #f0f0f0',
                    }}>
                      <span style={{ fontSize: 16 }}>📄</span>
                      <div style={{ flex: 1, fontSize: 13, color: '#2c3e50' }}>{src.title}</div>
                      <span style={{
                        fontSize: 10, fontWeight: 'bold', padding: '2px 8px',
                        borderRadius: 10, background: typeStyle.bg,
                        color: typeStyle.color, border: `1px solid ${typeStyle.border}`,
                      }}>
                        {typeStyle.label}
                      </span>
                    </div>
                  )
                })}
                <p style={{ fontSize: 11, color: '#aaa', marginTop: 8 }}>
                  These documents were retrieved from the knowledge base and sent to Gemini as context to generate the investigation above.
                </p>
              </div>
            ) : (
              <p style={{ fontSize: 13, color: '#aaa', fontStyle: 'italic' }}>
                No relevant sources found in knowledge base for this ticket.
                Add FAQs in the <strong>Knowledge Base</strong> page to improve AI accuracy.
              </p>
            )}
          </div>

          {/* Similar Tickets */}
          {ticket.similar_ticket_ids?.length > 0 && (
            <div className="card">
              <div className="card-header"><div className="card-title">🔗 Similar Tickets</div></div>
              <div>
                {ticket.similar_ticket_ids.map(tid => (
                  <button key={tid} id={`similar-${tid.toLowerCase()}`}
                    className="similar-chip" onClick={() => navigate(`/tickets/${tid}`)}>
                    #{tid}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── REPLY SECTION ── */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">📨 Reply to Customer</div>
              {messages.length > 0 && (
                <span style={{ fontSize: 12, color: '#999' }}>
                  {messages.length} message(s) sent
                </span>
              )}
            </div>

            {/* Thread */}
            {messages.length > 0 && (
              <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #eee' }}>
                <div style={{ fontSize: 12, fontWeight: 'bold', color: '#777', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Sent Messages
                </div>
                <MessageThread messages={messages} customerName={ticket.customer_name} />
              </div>
            )}

            {/* Reply form */}
            <ReplyPanel ticket={ticket} onMessageSent={handleMessageSent} />
          </div>
        </div>

        {/* RIGHT column */}
        <div>
          {/* Suggested Resolution */}
          <div className="resolution-box">
            <div className="res-label">✨ AI Suggested Resolution</div>
            <div className="res-text">{ticket.suggested_resolution || 'N/A'}</div>
          </div>

          {/* Ticket Actions */}
          <div className="card">
            <div className="card-header"><div className="card-title">⚡ Actions</div></div>
            {actDone ? (
              <p style={{ color: '#27ae60', fontWeight: 'bold', textAlign: 'center', padding: '10px 0', fontSize: 13 }}>
                ✓ Status → {actDone}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button id="action-resolve"  className="btn btn-success" disabled={actLoading || ticket.status === 'Resolved'}
                  onClick={() => handleAction('Resolved')}>✓ Resolve Ticket</button>
                <button id="action-escalate" className="btn btn-warning" disabled={actLoading || ticket.status === 'Escalated'}
                  onClick={() => handleAction('Escalated')}>↑ Escalate</button>
                <button id="action-pending"  className="btn btn-secondary" disabled={actLoading || ticket.status === 'Pending'}
                  onClick={() => handleAction('Pending')}>⏳ Mark Pending</button>
                <button id="action-reject"   className="btn btn-danger"  disabled={actLoading}
                  onClick={() => handleAction('Rejected')}>✕ Reject</button>
              </div>
            )}
          </div>

          {/* Ticket Info */}
          <div className="card">
            <div className="card-header"><div className="card-title">ℹ️ Ticket Info</div></div>
            {[
              ['ID',         `#${ticket.ticket_id}`],
              ['Customer',   ticket.customer_name],
              ['Email',      ticket.customer_email],
              ['Priority',   ticket.priority],
              ['Submitted by', ticket.created_by?.username],
              ['Created',    formatTime(ticket.created_at)],
              ['Updated',    formatTime(ticket.updated_at)],
            ].map(([label, val]) => (
              <div key={label} style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '6px 0', borderBottom: '1px solid #eee', fontSize: 12.5,
              }}>
                <span style={{ color: '#999', fontWeight: 'bold' }}>{label}</span>
                <span style={{ color: '#333', textAlign: 'right', maxWidth: 160,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
