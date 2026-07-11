import React, { useState } from 'react'

export default function TechnicalIssueForm({ onSubmit, issueType = 'Technical' }) {
  const [form, setForm] = useState({ subject: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.subject.trim()) e.subject = 'Subject is required'
    if (!form.description.trim()) e.description = 'Description is required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1200))
    onSubmit({ type: issueType, ...form })
  }

  const emoji = issueType === 'Account' ? '👤' : '⚙️'
  const badgeClass = issueType === 'Account' ? 'badge-account' : 'badge-technical'

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-header">
          <div className="card-title">{emoji} {issueType} Issue Details</div>
          <span className={`badge ${badgeClass}`}>{issueType}</span>
        </div>

        <div className="ai-panel" style={{ marginBottom: 20 }}>
          <div className="ai-header">
            <span className="ai-badge">⚡ AI</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              AI will handle investigation and suggest resolution automatically
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Similar tickets will be surfaced. Vector similarity search enabled.
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="tech-subject">Subject *</label>
          <input
            id="tech-subject"
            className={`form-input ${errors.subject ? 'border-danger' : ''}`}
            placeholder={issueType === 'Account' ? 'e.g. Cannot login to account' : 'e.g. Coupon code not working'}
            value={form.subject}
            onChange={e => { setForm({ ...form, subject: e.target.value }); setErrors({ ...errors, subject: '' }) }}
          />
          {errors.subject && <div className="form-error">⚠ {errors.subject}</div>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="tech-desc">Description *</label>
          <textarea
            id="tech-desc"
            className={`form-textarea ${errors.description ? 'border-danger' : ''}`}
            placeholder="Describe the issue in detail. Include any error messages or steps to reproduce..."
            value={form.description}
            onChange={e => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: '' }) }}
            style={{ minHeight: 120 }}
          />
          {errors.description && <div className="form-error">⚠ {errors.description}</div>}
        </div>

        <button
          id="submit-technical-ticket"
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
