import React, { useEffect, useState, useMemo } from 'react'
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

export default function TicketQueue() {
  const navigate                               = useNavigate()
  const [tickets,      setTickets]             = useState([])
  const [loading,      setLoading]             = useState(true)
  const [error,        setError]               = useState('')
  const [typeFilter,   setTypeFilter]          = useState('All')
  const [statusFilter, setStatusFilter]        = useState('All')
  const [search,       setSearch]              = useState('')

  useEffect(() => {
    api.getTickets()
      .then(setTickets)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => tickets.filter(t => {
    const mt = typeFilter   === 'All' || t.type   === typeFilter
    const ms = statusFilter === 'All' || t.status === statusFilter
    const q  = search.toLowerCase()
    const mq = !q || t.ticket_id?.toLowerCase().includes(q) ||
      t.subject?.toLowerCase().includes(q) || t.customer_name?.toLowerCase().includes(q)
    return mt && ms && mq
  }), [tickets, typeFilter, statusFilter, search])

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Ticket Queue</h1>
          <p>{loading ? '…' : `${filtered.length} ticket(s) found`}</p>
        </div>
        <button id="new-ticket" className="btn btn-primary" onClick={() => navigate('/create-ticket')}>
          + New Ticket
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '14px 16px', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <input id="queue-search" className="search-input"
            placeholder="Search ID, subject, customer..."
            value={search} onChange={e => setSearch(e.target.value)} style={{ width: 240 }} />

          <div>
            <b style={{ fontSize: 12, color: '#777', marginRight: 6 }}>Type:</b>
            <div className="filter-bar" style={{ display: 'inline-flex' }}>
              {['All','Payment','Refund','Order','Technical','Account'].map(f => (
                <button key={f} id={`ftype-${f.toLowerCase()}`}
                  className={`filter-chip ${typeFilter === f ? 'active' : ''}`}
                  onClick={() => setTypeFilter(f)}>{f}</button>
              ))}
            </div>
          </div>

          <div>
            <b style={{ fontSize: 12, color: '#777', marginRight: 6 }}>Status:</b>
            <div className="filter-bar" style={{ display: 'inline-flex' }}>
              {['All','Open','Pending','Resolved','Escalated'].map(f => (
                <button key={f} id={`fstatus-${f.toLowerCase()}`}
                  className={`filter-chip ${statusFilter === f ? 'active' : ''}`}
                  onClick={() => setStatusFilter(f)}>{f}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {error && <p style={{ color: '#e74c3c', padding: 16, fontSize: 13 }}>⚠ {error}</p>}
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Ticket ID</th><th>Subject</th><th>Customer</th>
                <th>Type</th><th>Priority</th><th>Status</th><th>Created</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: '#999' }}>Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8}>
                  <div className="empty-state"><h3>No tickets found</h3><p>Try adjusting filters</p></div>
                </td></tr>
              ) : filtered.map(t => (
                <tr key={t.id} id={`row-${t.ticket_id?.toLowerCase()}`}
                  onClick={() => navigate(`/tickets/${t.ticket_id}`)}>
                  <td style={{ fontWeight: 'bold', color: '#2980b9' }}>#{t.ticket_id}</td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.subject}
                  </td>
                  <td style={{ fontSize: 12 }}>
                    <div>{t.customer_name}</div>
                    <div style={{ color: '#999' }}>{t.customer_email}</div>
                  </td>
                  <td><span className={`badge ${typeColors[t.type] || ''}`}>{t.type}</span></td>
                  <td style={{ fontSize: 12 }}>{t.priority}</td>
                  <td><span className={`badge ${statusColors[t.status] || ''}`}>{t.status}</span></td>
                  <td style={{ fontSize: 12, color: '#999' }}>{timeAgo(t.created_at)}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm"
                      id={`view-${t.ticket_id?.toLowerCase()}`}
                      onClick={e => { e.stopPropagation(); navigate(`/tickets/${t.ticket_id}`) }}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
