import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function ResolutionCard({ resolution, ticketId }) {
  const navigate = useNavigate()

  return (
    <div className="resolution-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <span style={{
          background: 'rgba(16,217,138,0.15)',
          color: 'var(--success)',
          border: '1px solid rgba(16,217,138,0.3)',
          padding: '4px 12px',
          borderRadius: 99,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.5px',
          textTransform: 'uppercase',
        }}>
          ✨ Suggested Resolution
        </span>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
        {resolution}
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
        AI-generated resolution based on investigation findings. Review before applying.
      </div>
    </div>
  )
}
