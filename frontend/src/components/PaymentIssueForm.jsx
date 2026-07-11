import React, { useState } from 'react'

export default function PaymentIssueForm({ onSubmit }) {
  const [form, setForm] = useState({ paymentId: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.paymentId.trim()) e.paymentId = 'Payment ID is required'
    if (!form.description.trim()) e.description = 'Description is required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1200))
    onSubmit({ type: 'Payment', ...form })
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-header">
          <div className="card-title">💳 Payment Issue Details</div>
          <span className="badge badge-payment">Payment</span>
        </div>

        <div className="ai-panel" style={{ marginBottom: 20 }}>
          <div className="ai-header">
            <span className="ai-badge">⚡ AI</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Backend will verify against <strong>payments table</strong> automatically
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            AI will cross-check payment status, order creation, and gateway logs.
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="payment-id">Payment ID *</label>
          <input
            id="payment-id"
            className={`form-input ${errors.paymentId ? 'border-danger' : ''}`}
            placeholder="e.g. PAY123456"
            value={form.paymentId}
            onChange={e => { setForm({ ...form, paymentId: e.target.value }); setErrors({ ...errors, paymentId: '' }) }}
          />
          {errors.paymentId && <div className="form-error">⚠ {errors.paymentId}</div>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="payment-desc">Description *</label>
          <textarea
            id="payment-desc"
            className={`form-textarea ${errors.description ? 'border-danger' : ''}`}
            placeholder="Describe the payment issue in detail..."
            value={form.description}
            onChange={e => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: '' }) }}
          />
          {errors.description && <div className="form-error">⚠ {errors.description}</div>}
        </div>

        <button
          id="submit-payment-ticket"
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={loading}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          {loading ? (
            <>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
              Analyzing with AI...
            </>
          ) : (
            '🔍 Submit & Analyze'
          )}
        </button>
      </div>
    </form>
  )
}
