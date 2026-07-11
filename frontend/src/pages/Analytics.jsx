import React, { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import { api } from '../services/api'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'white', border: '1px solid #ddd', borderRadius: 4,
      padding: '8px 12px', fontSize: 12,
    }}>
      <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  )
}

export default function Analytics() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    api.getAnalytics()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p style={{ padding: 24, color: '#999' }}>Loading analytics…</p>
  if (error)   return <p style={{ padding: 24, color: '#e74c3c' }}>⚠ {error}</p>

  const { overview, by_type, daily, recent_resolved } = data

  const overviewCards = [
    { label: 'Total Tickets',  value: overview.total,     color: 'blue'   },
    { label: 'Open',           value: overview.open,      color: 'orange' },
    { label: 'Resolved',       value: overview.resolved,  color: 'green'  },
    { label: 'Escalated',      value: overview.escalated, color: 'red'    },
  ]

  const statusColors = { Open: 'badge-open', Resolved: 'badge-resolved', Pending: 'badge-pending', Escalated: 'badge-escalated' }
  const typeColors   = { Payment: 'badge-payment', Refund: 'badge-refund', Order: 'badge-order', Technical: 'badge-technical', Account: 'badge-account' }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Analytics</h1>
          <p>Real-time support performance metrics</p>
        </div>
      </div>

      {/* Overview cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        {overviewCards.map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Daily bar chart */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Ticket Volume — Last 7 Days</div>
          </div>
          {daily.every(d => d.tickets === 0) ? (
            <div className="empty-state"><h3>No tickets yet</h3><p>Create some tickets first</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={daily} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="day"      tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="tickets"  name="Created"  fill="#3498db" radius={[3,3,0,0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#27ae60" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 12, color: '#777' }}>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#3498db', borderRadius: 2, marginRight: 4 }} />Created</span>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#27ae60', borderRadius: 2, marginRight: 4 }} />Resolved</span>
          </div>
        </div>

        {/* Pie chart by type */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Tickets by Type</div>
          </div>
          {by_type.length === 0 ? (
            <div className="empty-state"><h3>No data yet</h3></div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={by_type} dataKey="count" nameKey="type" cx="50%" cy="50%"
                    outerRadius={70} labelLine={false}
                    label={({ name, percent }) => percent > 0.06 ? `${(percent * 100).toFixed(0)}%` : ''}>
                    {by_type.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6, fontSize: 12, color: '#555' }}>
                {by_type.map(t => (
                  <span key={t.type}>
                    <span style={{ display: 'inline-block', width: 8, height: 8, background: t.color, borderRadius: '50%', marginRight: 4 }} />
                    {t.type} ({t.count})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent resolved */}
      <div className="card">
        <div className="card-header"><div className="card-title">Recently Resolved</div></div>
        {recent_resolved.length === 0 ? (
          <div className="empty-state"><h3>No resolved tickets yet</h3></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Ticket ID</th><th>Type</th><th>Subject</th><th>Resolution</th><th>Customer</th></tr>
              </thead>
              <tbody>
                {recent_resolved.map(t => (
                  <tr key={t.ticket_id} id={`analytics-${t.ticket_id?.toLowerCase()}`}>
                    <td style={{ fontWeight: 'bold', color: '#2980b9' }}>#{t.ticket_id}</td>
                    <td><span className={`badge ${typeColors[t.type] || ''}`}>{t.type}</span></td>
                    <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.subject}</td>
                    <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.suggested_resolution}</td>
                    <td>{t.customer_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
