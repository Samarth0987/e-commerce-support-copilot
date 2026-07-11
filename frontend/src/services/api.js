// Central API helper using fetch + JWT from localStorage

const BASE = '/api'

function getToken() {
  return localStorage.getItem('token')
}

async function request(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  })

  if (res.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
    return
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.detail || 'Request failed')
  return data
}

export const api = {
  // Auth
  login: (username, password) =>
    request('POST', '/auth/login', { username, password }),

  // Tickets
  getTickets:        ()            => request('GET',    '/tickets/'),
  getTicket:         (id)          => request('GET',    `/tickets/${id}`),
  createTicket:      (data)        => request('POST',   '/tickets/', data),
  updateTicket:      (id, status)  => request('PATCH',  `/tickets/${id}`, { status }),
  deleteTicket:      (id)          => request('DELETE', `/tickets/${id}`),

  // Messages
  sendMessage:       (tid, msg)    => request('POST', `/tickets/${tid}/messages`, { message: msg }),
  getMessages:       (tid)         => request('GET',  `/tickets/${tid}/messages`),
  getSuggestedReply: (tid)         => request('GET',  `/tickets/${tid}/suggest-reply`),

  // Knowledge Base
  getKnowledge:      ()            => request('GET',    '/knowledge/'),
  addKnowledge:      (data)        => request('POST',   '/knowledge/', data),
  deleteKnowledge:   (id)          => request('DELETE', `/knowledge/${id}`),

  // Analytics
  getAnalytics:      ()            => request('GET', '/analytics/'),
}
