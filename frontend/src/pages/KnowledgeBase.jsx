import React, { useEffect, useState } from 'react'
import { api } from '../services/api'

const TYPE_LABELS = { faq: 'FAQ', product: 'Product Doc', resolved: 'Resolved Ticket' }
const TYPE_COLORS = {
  faq:      { bg: '#ebf5fb', color: '#1a5276', border: '#bee3f8' },
  product:  { bg: '#e8f8f5', color: '#1e8449', border: '#a9dfbf' },
  resolved: { bg: '#f9f0ff', color: '#6c3483', border: '#d7bde2' },
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function KnowledgeBase() {
  const [docs,    setDocs]    = useState([])
  const [loading, setLoading] = useState(true)
  const [form,    setForm]    = useState({ title: '', content: '', doc_type: 'faq' })
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState('')
  const [filter,  setFilter]  = useState('all')

  const load = () => {
    setLoading(true)
    api.getKnowledge()
      .then(setDocs)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      setError('Title and content are required'); return
    }
    setSaving(true); setError(''); setSuccess('')
    try {
      const added = await api.addKnowledge(form)
      setDocs(prev => [added, ...prev])
      setForm({ title: '', content: '', doc_type: 'faq' })
      setSuccess(`✅ "${added.title}" added (${added.chunk_count} chunk${added.chunk_count !== 1 ? 's' : ''} indexed)`)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return
    try {
      await api.deleteKnowledge(id)
      setDocs(prev => prev.filter(d => d.id !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  const filtered = filter === 'all' ? docs : docs.filter(d => d.doc_type === filter)
  const counts   = { all: docs.length, faq: docs.filter(d => d.doc_type === 'faq').length, product: docs.filter(d => d.doc_type === 'product').length, resolved: docs.filter(d => d.doc_type === 'resolved').length }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>📚 Knowledge Base</h1>
          <p>FAQs and product documents that the AI reads to answer tickets</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 16, alignItems: 'start' }}>

        {/* ── Add Document Form ── */}
        <div className="card" style={{ position: 'sticky', top: 70 }}>
          <div className="card-header">
            <div className="card-title">➕ Add to Knowledge Base</div>
          </div>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.doc_type}
                onChange={e => setForm(f => ({ ...f, doc_type: e.target.value }))}>
                <option value="faq">FAQ</option>
                <option value="product">Product Document</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" placeholder="e.g. Refund Policy"
                value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Content</label>
              <textarea className="form-textarea" rows={7}
                placeholder="Paste the full FAQ or document content here. The AI will read this when a related ticket comes in."
                value={form.content}
                onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              />
              {form.content && (
                <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
                  ~{Math.ceil(form.content.split(' ').length / 130)} chunk(s) will be created
                </div>
              )}
            </div>

            {error   && <p style={{ color: '#e74c3c', fontSize: 12, marginBottom: 8 }}>⚠ {error}</p>}
            {success && <p style={{ color: '#27ae60', fontSize: 12, marginBottom: 8 }}>{success}</p>}

            <button id="add-kb-btn" type="submit" className="btn btn-primary"
              disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
              {saving ? '⟳ Indexing…' : '📥 Add & Index Document'}
            </button>
          </form>

          <div style={{
            marginTop: 16, padding: '10px 12px', background: '#f0f8ff',
            border: '1px solid #bee3f8', borderRadius: 4, fontSize: 12, color: '#1a5276',
          }}>
            <strong>💡 How this works:</strong><br />
            Documents are split into chunks → embedded using Gemini → stored as vectors.
            When a ticket is created, the AI retrieves the most relevant chunks and uses them to investigate the issue.
          </div>
        </div>

        {/* ── Document List ── */}
        <div>
          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
            {[['all', 'All'], ['faq', 'FAQs'], ['product', 'Product Docs'], ['resolved', 'Resolved Tickets']].map(([val, label]) => (
              <button key={val} className={`filter-chip ${filter === val ? 'active' : ''}`}
                onClick={() => setFilter(val)}>
                {label} <span style={{ marginLeft: 4, opacity: 0.7 }}>({counts[val] || 0})</span>
              </button>
            ))}
          </div>

          {loading && <p style={{ color: '#999', textAlign: 'center', padding: 40 }}>Loading…</p>}

          {!loading && filtered.length === 0 && (
            <div className="card">
              <div className="empty-state">
                <div style={{ fontSize: 36, marginBottom: 12 }}>📄</div>
                <h3>No documents yet</h3>
                <p>Add FAQs or product policies to improve AI accuracy</p>
              </div>
            </div>
          )}

          {filtered.map(doc => {
            const style = TYPE_COLORS[doc.doc_type] || TYPE_COLORS.faq
            return (
              <div key={doc.id} id={`kb-doc-${doc.id}`} className="card" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{
                        fontSize: 11, fontWeight: 'bold', padding: '2px 8px', borderRadius: 10,
                        background: style.bg, color: style.color, border: `1px solid ${style.border}`,
                      }}>
                        {TYPE_LABELS[doc.doc_type] || doc.doc_type}
                      </span>
                      <span style={{ fontSize: 11, color: '#aaa' }}>
                        {doc.chunk_count} chunk{doc.chunk_count !== 1 ? 's' : ''} · {formatDate(doc.created_at)}
                      </span>
                    </div>
                    <div style={{ fontWeight: 'bold', fontSize: 14, color: '#2c3e50', marginBottom: 6 }}>
                      {doc.title}
                    </div>
                    <div style={{
                      fontSize: 12.5, color: '#666', lineHeight: 1.6,
                      overflow: 'hidden', display: '-webkit-box',
                      WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                    }}>
                      {doc.content}
                    </div>
                  </div>
                  {doc.doc_type !== 'resolved' && (
                    <button
                      id={`delete-kb-${doc.id}`}
                      onClick={() => handleDelete(doc.id, doc.title)}
                      style={{
                        background: 'none', border: '1px solid #ddd', borderRadius: 4,
                        padding: '4px 10px', cursor: 'pointer', color: '#e74c3c',
                        fontSize: 12, flexShrink: 0,
                      }}
                    >
                      🗑 Delete
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
