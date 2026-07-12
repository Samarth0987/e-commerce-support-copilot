import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login }                 = useAuth()
  const navigate                  = useNavigate()
  const [username, setUsername]   = useState('')
  const [password, setPassword]   = useState('')
  const [error,    setError]      = useState('')
  const [loading,  setLoading]    = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(username, password)
      navigate(
        user.role === 'agent' ? '/dashboard' :
        user.role === 'admin' ? '/admin-dashboard' :
        '/create-ticket'
      )
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const fillCreds = (u, p) => { setUsername(u); setPassword(p); setError('') }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#f5f5f5',
    }}>
      <div style={{ width: 380 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>🤖</div>
          <h1 style={{ fontSize: 22, fontWeight: 'bold', color: '#2c3e50', marginBottom: 4 }}>
            Support Resolution Copilot
          </h1>
          <p style={{ color: '#999', fontSize: 13 }}>AI-powered e-commerce support system</p>
        </div>

        {/* Login Form */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Login to your account</div>
          </div>

          {error && (
            <div style={{
              background: '#fadbd8', border: '1px solid #f1948a', borderRadius: 4,
              padding: '10px 12px', marginBottom: 16, color: '#922b21', fontSize: 13,
            }}>
              ⚠ {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-username">Username</label>
              <input
                id="login-username"
                className="form-input"
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                className="form-input"
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <button
              id="login-submit"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
            >
              {loading ? '⟳ Logging in...' : '→ Login'}
            </button>
          </form>
        </div>

        {/* Test Credentials */}
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 'bold', color: '#777', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🔑 Test Credentials
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <button
              id="fill-admin-creds"
              onClick={() => fillCreds('admin', 'admin123')}
              style={{
                padding: '10px', border: '1px solid #ddd', borderRadius: 4,
                background: '#f4ecf7', cursor: 'pointer', textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 18, marginBottom: 4 }}>🛡️</div>
              <div style={{ fontSize: 12, fontWeight: 'bold', color: '#2c3e50' }}>Admin</div>
              <div style={{ fontSize: 11, color: '#999' }}>admin / admin123</div>
              <div style={{ fontSize: 10, color: '#8e44ad', marginTop: 3 }}>View all activity</div>
            </button>
            <button
              id="fill-agent-creds"
              onClick={() => fillCreds('agent', 'agent123')}
              style={{
                flex: 1, padding: '10px', border: '1px solid #ddd', borderRadius: 4,
                background: '#ebf5fb', cursor: 'pointer', textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 18, marginBottom: 4 }}>🧑‍💼</div>
              <div style={{ fontSize: 12, fontWeight: 'bold', color: '#2c3e50' }}>Agent</div>
              <div style={{ fontSize: 11, color: '#999' }}>agent / agent123</div>
              <div style={{ fontSize: 10, color: '#27ae60', marginTop: 3 }}>Full access</div>
            </button>
            <button
              id="fill-user-creds"
              onClick={() => fillCreds('user', 'user123')}
              style={{
                flex: 1, padding: '10px', border: '1px solid #ddd', borderRadius: 4,
                background: '#eafaf1', cursor: 'pointer', textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 18, marginBottom: 4 }}>👤</div>
              <div style={{ fontSize: 12, fontWeight: 'bold', color: '#2c3e50' }}>User</div>
              <div style={{ fontSize: 11, color: '#999' }}>user / user123</div>
              <div style={{ fontSize: 10, color: '#e67e22', marginTop: 3 }}>Create tickets only</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
