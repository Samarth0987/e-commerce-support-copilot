import React, { useState } from 'react'

export default function OrderIssueForm({ onSubmit }) {
  const [form, setForm] = useState({ orderId: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.orderId.trim()) e.orderId = 'Order ID is required'
    if (!form.description.trim()) e.description = 'Description is required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1200))
    onSubmit({ type: 'Order', ...form })
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-header">
          <div className="card-title">📦 Order Issue Details</div>
          <span className="badge badge-order">Order</span>
        </div>

        <div className="ai-panel" style={{ marginBottom: 20 }}>
          <div className="ai-header">
            <span className="ai-badge">⚡ AI</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Backend will verify against <strong>orders table</strong> automatically
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            AI will check order status, delivery records, and warehouse logs.
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="order-id">Order ID *</label>
          <input
            id="order-id"
            className={`form-input ${errors.orderId ? 'border-danger' : ''}`}
            placeholder="e.g. ORD-9134"
            value={form.orderId}
            onChange={e => { setForm({ ...form, orderId: e.target.value }); setErrors({ ...errors, orderId: '' }) }}
          />
          {errors.orderId && <div className="form-error">⚠ {errors.orderId}</div>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="order-desc">Description *</label>
          <textarea
            id="order-desc"
            className={`form-textarea ${errors.description ? 'border-danger' : ''}`}
            placeholder="Describe the order issue..."
            value={form.description}
            onChange={e => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: '' }) }}
          />
          {errors.description && <div className="form-error">⚠ {errors.description}</div>}
        </div>

        <button
          id="submit-order-ticket"
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={loading}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          {loading ? '⟳ Analyzing...' : '🔍 Submit & Analyze'}
        </button>
      </div>
    </form>
  )
}
