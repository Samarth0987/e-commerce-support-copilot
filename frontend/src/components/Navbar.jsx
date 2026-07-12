import React from 'react'
import { useLocation } from 'react-router-dom'

const pageMeta = {
  '/admin-dashboard': 'Admin Dashboard',
  '/dashboard':     'Dashboard',
  '/create-ticket': 'Create Ticket',
  '/tickets':       'Ticket Queue',
  '/analytics':     'Analytics',
}

export default function Navbar() {
  const location = useLocation()
  const isDetail = location.pathname.startsWith('/tickets/') && location.pathname !== '/tickets'
  const title    = isDetail ? `Ticket ${location.pathname.split('/').pop()}` : (pageMeta[location.pathname] || 'Page')

  return (
    <header className="navbar">
      <div>
        <div className="page-title">{title}</div>
        <div className="breadcrumb">Support Copilot &rsaquo; {title}</div>
      </div>
      <div className="navbar-right">
        <input id="navbar-search" className="search-input" placeholder="Search tickets..." />
        <span style={{ fontSize: 13, color: '#999' }}>🔔</span>
      </div>
    </header>
  )
}
