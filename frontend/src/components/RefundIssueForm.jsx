import React, { useState } from 'react'

export default function RefundIssueForm({ onSubmit }) {
  const [form, setForm] = useState({ orderId: '', refundId: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.orderId.trim()) e.orderId = 'Order ID is required'
    if (!form.refundId.trim()) e.refundId = 'Refund ID is required'
    if (!form.description.trim()) e.description = 'Description is required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1200))
    onSubmit({ type: 'Refund', ...form })
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-header">
          <div className="card-title">↩️ Refund Issue Details</div>
          <span className="badge badge-refund">Refund</span>
        </div>

        <div className="ai-panel" style={{ marginBottom: 20 }}>
          <div className="ai-header">
            <span className="ai-badge">⚡ AI</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Backend will verify against <strong>refunds table</strong> automatically
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            AI will check refund status, processing timelines, and bank details.
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="refund-order-id">Order ID *</label>
          <input
            id="refund-order-id"
            className={`form-input ${errors.orderId ? 'border-danger' : ''}`}
            placeholder="e.g. ORD-8821"
            value={form.orderId}
            onChange={e => { setForm({ ...form, orderId: e.target.value }); setErrors({ ...errors, orderId: '' }) }}
          />
          {errors.orderId && <div className="form-error">⚠ {errors.orderId}</div>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="refund-id">Refund ID *</label>
          <input
            id="refund-id"
            className={`form-input ${errors.refundId ? 'border-danger' : ''}`}
            placeholder="e.g. REF-4421"
            value={form.refundId}
            onChange={e => { setForm({ ...form, refundId: e.target.value }); setErrors({ ...errors, refundId: '' }) }}
          />
          {errors.refundId && <div className="form-error">⚠ {errors.refundId}</div>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="refund-desc">Description *</label>
          <textarea
            id="refund-desc"
            className={`form-textarea ${errors.description ? 'border-danger' : ''}`}
            placeholder="Describe the refund issue..."
            value={form.description}
            onChange={e => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: '' }) }}
          />
          {errors.description && <div className="form-error">⚠ {errors.description}</div>}
        </div>

        <button
          id="submit-refund-ticket"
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
