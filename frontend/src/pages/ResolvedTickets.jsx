import React from 'react'
import { useNavigate } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { mockTickets } from '../services/mockData'

export default function ResolvedTickets() {
  const navigate = useNavigate()
  const resolved = mockTickets.filter(t => t.status === 'Resolved')

  return (
    <div className="fade-in-up">
      <div className="page-header">
        <div className="page-header-left">
          <h1>Resolved Tickets</h1>
          <p>{resolved.length} tickets resolved</p>
        </div>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Subject</th>
                <th>Type</th>
                <th>Customer</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {resolved.map(t => (
                <tr key={t.id} onClick={() => navigate(`/tickets/${t.id}`)} id={`resolved-row-${t.id.toLowerCase()}`}>
                  <td>#{t.id}</td>
                  <td>{t.subject}</td>
                  <td><StatusBadge type={t.type} /></td>
                  <td>{t.customerName}</td>
                  <td><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
