import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

const departmentMap = {
  Payment: 'Payments Department',
  Refund: 'Finance Department',
  Order: 'Logistics Department',
  Technical: 'Engineering Department',
  Account: 'Account Security Department',
}

const severityStyles = {
  High: { bg: '#fdecea', border: '#f5b7b1', text: '#922b21' },
  Medium: { bg: '#fef5e7', border: '#f8c471', text: '#9c640c' },
  Low: { bg: '#eafaf1', border: '#a9dfbf', text: '#1e8449' },
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

function normalizeIssue(ticket) {
  return `${ticket.type}::${(ticket.subject || '').trim().toLowerCase()}`
}

function buildIncidentClusters(tickets) {
  const grouped = new Map()

  tickets.forEach(ticket => {
    const key = normalizeIssue(ticket)
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        type: ticket.type,
        subject: ticket.subject,
        count: 0,
        statuses: new Set(),
        priorities: new Set(),
        latestCreatedAt: ticket.created_at,
        examples: [],
      })
    }

    const group = grouped.get(key)
    group.count += 1
    group.statuses.add(ticket.status)
    group.priorities.add(ticket.priority)
    if (ticket.created_at > group.latestCreatedAt) group.latestCreatedAt = ticket.created_at
    if (group.examples.length < 3) {
      group.examples.push({
        ticket_id: ticket.ticket_id,
        customer_name: ticket.customer_name,
        created_at: ticket.created_at,
      })
    }
  })

  return Array.from(grouped.values())
    .filter(group => group.count >= 2)
    .map(group => ({
      ...group,
      severity:
        group.count >= 4 ? 'High' :
        group.count >= 3 ? 'Medium' :
        'Low',
      statuses: Array.from(group.statuses),
      priorities: Array.from(group.priorities),
      department: departmentMap[group.type] || 'Operations Department',
    }))
    .sort((a, b) => b.count - a.count || b.latestCreatedAt.localeCompare(a.latestCreatedAt))
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [tickets, setTickets] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getTickets(), api.getAnalytics()])
      .then(([ticketData, analyticsData]) => {
        setTickets(ticketData)
        setAnalytics(analyticsData)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const clusters = useMemo(() => buildIncidentClusters(tickets), [tickets])

  const summaryCards = analytics ? [
    { label: 'Total Activities', value: analytics.overview.total, color: 'blue' },
    { label: 'Open Cases', value: analytics.overview.open, color: 'orange' },
    { label: 'Escalated', value: analytics.overview.escalated, color: 'red' },
    { label: 'Repeated Issue Groups', value: clusters.length, color: 'purple' },
  ] : []

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Admin Operations Dashboard</h1>
          <p>Monitor all ticket activity and spot repeated issues across departments</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/tickets')}>
          View All Activities
        </button>
      </div>

      {loading && <p style={{ color: '#999' }}>Loading admin dashboard…</p>}
      {error && <p style={{ color: '#e74c3c' }}>⚠ {error}</p>}

      {!loading && !error && (
        <>
          <div className="stats-grid">
            {summaryCards.map(card => (
              <div key={card.label} className={`stat-card ${card.color}`}>
                <div className="stat-value">{card.value}</div>
                <div className="stat-label">{card.label}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Repeated Issues Requiring Department Attention</div>
            </div>

            {clusters.length === 0 ? (
              <div className="empty-state">
                <h3>No repeated issue clusters yet</h3>
                <p>Admin alerts will appear here when similar issues are raised more than once.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {clusters.map(cluster => {
                  const palette = severityStyles[cluster.severity]
                  return (
                    <div
                      key={cluster.key}
                      style={{
                        border: `1px solid ${palette.border}`,
                        background: palette.bg,
                        borderRadius: 6,
                        padding: 16,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: '#2c3e50', marginBottom: 6 }}>
                            {cluster.subject}
                          </div>
                          <div style={{ fontSize: 12, color: '#555', marginBottom: 8 }}>
                            {cluster.type} · {cluster.count} similar tickets · latest activity {formatDate(cluster.latestCreatedAt)}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 11 }}>
                            <span className="badge badge-open">{cluster.severity} attention</span>
                            {cluster.statuses.map(status => (
                              <span key={status} className="badge badge-pending">{status}</span>
                            ))}
                            {cluster.priorities.map(priority => (
                              <span key={priority} className="badge badge-technical">{priority}</span>
                            ))}
                          </div>
                        </div>

                        <button
                          className="btn btn-secondary"
                          type="button"
                          title="Placeholder button only"
                        >
                          Report to {cluster.department}
                        </button>
                      </div>

                      <div style={{ marginTop: 12, fontSize: 12, color: palette.text }}>
                        Admin note: Multiple customers are facing the same issue pattern. This should be reviewed by the relevant team.
                      </div>

                      <div style={{ marginTop: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#2c3e50', marginBottom: 6 }}>
                          Related activity
                        </div>
                        <div style={{ display: 'grid', gap: 6 }}>
                          {cluster.examples.map(example => (
                            <button
                              key={example.ticket_id}
                              type="button"
                              className="ticket-item"
                              style={{ textAlign: 'left', width: '100%' }}
                              onClick={() => navigate(`/tickets/${example.ticket_id}`)}
                            >
                              <div style={{ flex: 1 }}>
                                <div className="ticket-item-id">#{example.ticket_id}</div>
                                <div className="ticket-item-meta">
                                  {example.customer_name} · {formatDate(example.created_at)}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">All Activity Snapshot</div>
            </div>
            {tickets.length === 0 ? (
              <div className="empty-state">
                <h3>No activities yet</h3>
                <p>Customer and agent actions will show up here once tickets start flowing.</p>
              </div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Ticket ID</th>
                      <th>Type</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Customer</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.slice(0, 10).map(ticket => (
                      <tr key={ticket.ticket_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tickets/${ticket.ticket_id}`)}>
                        <td style={{ fontWeight: 700, color: '#2980b9' }}>#{ticket.ticket_id}</td>
                        <td>{ticket.type}</td>
                        <td>{ticket.subject}</td>
                        <td>{ticket.status}</td>
                        <td>{ticket.priority}</td>
                        <td>{ticket.customer_name}</td>
                        <td>{formatDate(ticket.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
