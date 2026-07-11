import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api }     from '../services/api'

const issueTypes = [
  { value: 'Payment',   label: 'Payment Issue',   emoji: '💳', desc: 'Failed payments, double charges' },
  { value: 'Refund',    label: 'Refund Issue',    emoji: '↩️', desc: 'Delayed or missing refunds'      },
  { value: 'Order',     label: 'Order Issue',     emoji: '📦', desc: 'Wrong or missing delivery'       },
  { value: 'Technical', label: 'Technical Issue', emoji: '⚙️', desc: 'App errors, coupon problems'     },
  { value: 'Account',   label: 'Account Issue',   emoji: '👤', desc: 'Login or account locked'         },
]

export default function CreateTicket() {
  const navigate       = useNavigate()
  const { user }       = useAuth()
  const [step, setStep]= useState(1)
  const [type, setType]= useState('')
  const [done, setDone]= useState(false)
  const [created, setCreated] = useState(null)

  // Form fields
  const [subject,     setSubject]    = useState('')
  const [description, setDesc]       = useState('')
  const [paymentId,   setPaymentId]  = useState('')
  const [orderId,     setOrderId]    = useState('')
  const [refundId,    setRefundId]   = useState('')
  const [priority,    setPriority]   = useState('Medium')
  const [error,       setError]      = useState('')
  const [loading,     setLoading]    = useState(false)

  const handleTypeSelect = (t) => { setType(t); setStep(2); setError('') }

  const buildSubject = () => {
    if (subject.trim()) return subject.trim()
    if (type === 'Payment') return `Payment Issue${paymentId ? ' - ' + paymentId : ''}`
    if (type === 'Refund')  return `Refund Issue${orderId   ? ' - ' + orderId   : ''}`
    if (type === 'Order')   return `Order Issue${orderId    ? ' - ' + orderId   : ''}`
    return `${type} Issue`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!description.trim()) { setError('Description is required'); return }
    setError(''); setLoading(true)
    try {
      const ticket = await api.createTicket({
        type,
        subject:     buildSubject(),
        description: description.trim(),
        priority,
        payment_id:  paymentId || null,
        order_id:    orderId   || null,
        refund_id:   refundId  || null,
      })
      setCreated(ticket)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // ─── Success screen ─────────────────────────────────────────────────────────
  if (done && created) return (
    <div style={{ textAlign: 'center', marginTop: 60 }}>
      <div style={{ fontSize: 48 }}>✅</div>
      <h2 style={{ margin: '12px 0 6px', color: '#27ae60' }}>
        Ticket #{created.ticket_id} Created!
      </h2>
      <p style={{ color: '#666', marginBottom: 20 }}>
        AI investigation is complete. Suggested: <strong>{created.suggested_resolution}</strong>
      </p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        {user?.role === 'agent' && (
          <button className="btn btn-primary" onClick={() => navigate(`/tickets/${created.ticket_id}`)}>
            View Ticket
          </button>
        )}
        <button className="btn btn-secondary" onClick={() => {
          setDone(false); setStep(1); setType('')
          setSubject(''); setDesc(''); setPaymentId(''); setOrderId(''); setRefundId('')
        }}>
          + Create Another
        </button>
        {user?.role === 'agent' && (
          <button className="btn btn-secondary" onClick={() => navigate('/tickets')}>Queue</button>
        )}
      </div>
    </div>
  )

  // ─── Step 1: Type selection ──────────────────────────────────────────────────
  if (step === 1) return (
    <div style={{ maxWidth: 600 }}>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Create New Ticket</h1>
          <p>Step 1 of 2 — Choose issue type</p>
        </div>
      </div>

      {/* Step row */}
      <div className="step-row" style={{ marginBottom: 20 }}>
        <div className="step-circle active">1</div>
        <span className="step-text active">Issue Type</span>
        <div className="step-line" />
        <div className="step-circle inactive">2</div>
        <span className="step-text">Details</span>
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title">Select Issue Type</div></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {issueTypes.map(t => (
            <button
              key={t.value}
              id={`type-${t.value.toLowerCase()}`}
              className={`type-card ${type === t.value ? 'selected' : ''}`}
              onClick={() => handleTypeSelect(t.value)}
            >
              <div className="type-card-emoji">{t.emoji}</div>
              <div className="type-card-label">{t.label}</div>
              <div className="type-card-desc">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  // ─── Step 2: Form ────────────────────────────────────────────────────────────
  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Create New Ticket</h1>
          <p>Step 2 of 2 — Fill in details</p>
        </div>
      </div>

      {/* Step row */}
      <div className="step-row" style={{ marginBottom: 20 }}>
        <div className="step-circle done">✓</div>
        <span className="step-text">Issue Type</span>
        <div className="step-line done" />
        <div className="step-circle active">2</div>
        <span className="step-text active">Details</span>
      </div>

      <button className="btn btn-secondary btn-sm" id="back-btn" onClick={() => setStep(1)} style={{ marginBottom: 14 }}>
        ← Back
      </button>

      <div className="card">
        <div className="card-header">
          <div className="card-title">
            {issueTypes.find(t => t.value === type)?.emoji} {type} Issue Details
          </div>
          <span className={`badge badge-${type.toLowerCase()}`}>{type}</span>
        </div>

        {error && (
          <div style={{
            background: '#fadbd8', border: '1px solid #f1948a', borderRadius: 4,
            padding: '8px 12px', marginBottom: 14, color: '#922b21', fontSize: 13,
          }}>
            ⚠ {error}
          </div>
        )}

        {/* Info about AI */}
        <div style={{
          background: '#ebf5fb', border: '1px solid #bee3f8', borderRadius: 4,
          padding: '8px 12px', marginBottom: 16, fontSize: 12, color: '#1a5276',
        }}>
          🤖 AI will investigate automatically after ticket creation
        </div>

        <form onSubmit={handleSubmit}>
          {/* Payment ID */}
          {type === 'Payment' && (
            <div className="form-group">
              <label className="form-label" htmlFor="payment-id">Payment ID *</label>
              <input id="payment-id" className="form-input" placeholder="e.g. PAY123456"
                value={paymentId} onChange={e => setPaymentId(e.target.value)} required />
            </div>
          )}

          {/* Order ID */}
          {(type === 'Refund' || type === 'Order') && (
            <div className="form-group">
              <label className="form-label" htmlFor="order-id">Order ID *</label>
              <input id="order-id" className="form-input" placeholder="e.g. ORD-8821"
                value={orderId} onChange={e => setOrderId(e.target.value)} required />
            </div>
          )}

          {/* Refund ID */}
          {type === 'Refund' && (
            <div className="form-group">
              <label className="form-label" htmlFor="refund-id">Refund ID *</label>
              <input id="refund-id" className="form-input" placeholder="e.g. REF-4421"
                value={refundId} onChange={e => setRefundId(e.target.value)} required />
            </div>
          )}

          {/* Subject for Technical/Account */}
          {(type === 'Technical' || type === 'Account') && (
            <div className="form-group">
              <label className="form-label" htmlFor="subject">Subject *</label>
              <input id="subject" className="form-input"
                placeholder={type === 'Account' ? 'e.g. Cannot login to account' : 'e.g. Coupon code not working'}
                value={subject} onChange={e => setSubject(e.target.value)} required />
            </div>
          )}

          {/* Description — always */}
          <div className="form-group">
            <label className="form-label" htmlFor="description">Description *</label>
            <textarea id="description" className="form-textarea"
              placeholder="Describe the issue in detail..."
              value={description} onChange={e => setDesc(e.target.value)} required />
          </div>

          {/* Priority */}
          <div className="form-group">
            <label className="form-label" htmlFor="priority">Priority</label>
            <select id="priority" className="form-select" value={priority} onChange={e => setPriority(e.target.value)}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>

          <button id="submit-ticket" type="submit" className="btn btn-primary"
            disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '10px' }}>
            {loading ? '⟳ Submitting & Analyzing...' : '🔍 Submit Ticket'}
          </button>
        </form>
      </div>
    </div>
  )
}
