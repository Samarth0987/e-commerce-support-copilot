import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const agentNav = [
  { path: '/dashboard',       label: '🏠 Dashboard'      },
  { path: '/tickets',         label: '📋 Ticket Queue'   },
  { path: '/create-ticket',   label: '➕ Create Ticket'   },
  { path: '/knowledge-base',  label: '📚 Knowledge Base' },
  { path: '/analytics',       label: '📊 Analytics'      },
]

const adminNav = [
  { path: '/admin-dashboard', label: '🛡️ Admin Dashboard' },
  { path: '/tickets',         label: '📋 All Activities'  },
  { path: '/analytics',       label: '📊 Analytics'       },
]

const userNav = [
  { path: '/my-tickets',      label: '🎫 My Tickets'     },
  { path: '/create-ticket',   label: '➕ New Ticket'      },
]

export default function Sidebar() {
  const navigate         = useNavigate()
  const location         = useLocation()
  const { user, logout } = useAuth()

  const navItems =
    user?.role === 'agent' ? agentNav :
    user?.role === 'admin' ? adminNav :
    userNav

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        🤖 Support Copilot
        <div className="brand-subtitle">RAG · Gemini AI</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Menu</div>
        {navItems.map(item => {
          const isActive =
            location.pathname === item.path ||
            (item.path !== '/dashboard' && item.path !== '/my-tickets' &&
             location.pathname.startsWith(item.path))
          return (
            <button
              key={item.path}
              id={`nav-${item.path.replace(/\//g, '')}`}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontWeight: 'bold', color: '#ecf0f1', fontSize: 13 }}>
            {user?.role === 'agent' ? '🧑‍💼' : user?.role === 'admin' ? '🛡️' : '👤'} {user?.username}
          </div>
          <div style={{ marginTop: 4 }}>
            <span style={{
              background: user?.role === 'agent' ? '#3498db' : user?.role === 'admin' ? '#8e44ad' : '#27ae60',
              color: 'white', padding: '2px 8px', borderRadius: 10,
              fontSize: 10, fontWeight: 'bold',
            }}>
              {user?.role?.toUpperCase()}
            </span>
          </div>
        </div>
        <button id="logout-btn" onClick={() => { logout(); navigate('/login') }}
          style={{
            width: '100%', padding: 7, background: '#e74c3c', color: 'white',
            border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12, fontWeight: 'bold',
          }}>
          🚪 Logout
        </button>
      </div>
    </aside>
  )
}
