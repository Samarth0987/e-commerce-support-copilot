import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

import Sidebar        from './components/Sidebar'
import Navbar         from './components/Navbar'
import Login          from './pages/Login'
import Dashboard      from './pages/Dashboard'
import CreateTicket   from './pages/CreateTicket'
import TicketQueue    from './pages/TicketQueue'
import TicketDetails  from './pages/TicketDetails'
import Analytics      from './pages/Analytics'
import KnowledgeBase  from './pages/KnowledgeBase'
import MyTickets      from './pages/MyTickets'
import MyTicketDetail from './pages/MyTicketDetail'

function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  )
}

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>Loading…</div>
  if (!user)   return <Navigate to="/login" replace />
  return children
}

function AgentRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user)              return <Navigate to="/login"     replace />
  if (user.role !== 'agent') return <Navigate to="/my-tickets" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  const defaultPath = user ? (user.role === 'agent' ? '/dashboard' : '/my-tickets') : '/login'

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={user ? <Navigate to={defaultPath} replace /> : <Login />} />

      {/* Agent-only */}
      <Route path="/dashboard"      element={<AgentRoute><AppLayout><Dashboard     /></AppLayout></AgentRoute>} />
      <Route path="/tickets"        element={<AgentRoute><AppLayout><TicketQueue   /></AppLayout></AgentRoute>} />
      <Route path="/tickets/:id"    element={<AgentRoute><AppLayout><TicketDetails /></AppLayout></AgentRoute>} />
      <Route path="/analytics"      element={<AgentRoute><AppLayout><Analytics     /></AppLayout></AgentRoute>} />
      <Route path="/knowledge-base" element={<AgentRoute><AppLayout><KnowledgeBase /></AppLayout></AgentRoute>} />

      {/* User + Agent */}
      <Route path="/create-ticket"  element={<PrivateRoute><AppLayout><CreateTicket   /></AppLayout></PrivateRoute>} />
      <Route path="/my-tickets"     element={<PrivateRoute><AppLayout><MyTickets       /></AppLayout></PrivateRoute>} />
      <Route path="/my-tickets/:id" element={<PrivateRoute><AppLayout><MyTicketDetail  /></AppLayout></PrivateRoute>} />

      {/* Fallbacks */}
      <Route path="/" element={<Navigate to={defaultPath} replace />} />
      <Route path="*" element={<Navigate to={defaultPath} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
