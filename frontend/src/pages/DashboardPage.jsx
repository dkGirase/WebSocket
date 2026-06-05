import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useWebSocketContext } from '../context/WebSocketContext'
import api from '../api/axios'

/**
 * DashboardPage — Live statistics and WebSocket concept reference.
 *
 * Demonstrates:
 * - Real-time stat updates via WebSocket subscriptions
 * - Live activity event log
 * - All WebSocket concepts in one reference view
 */
export default function DashboardPage() {
  const { user, getToken } = useAuth()
  const token = getToken()

  const [stats, setStats] = useState({
    onlineCount: 0,
    totalUsers: 0,
    totalRooms: 0,
  })
  const [onlineUsers, setOnlineUsers] = useState([])
  const [activityLog, setActivityLog] = useState([])
  const { connected, connectionStatus, subscribe, unsubscribe } = useWebSocketContext()
  const logRef = useRef(null)

  const addActivity = (type, text) => {
    const time = new Date().toLocaleTimeString()
    setActivityLog(prev => [{ type, text, time, id: Date.now() }, ...prev].slice(0, 30))
  }

  // Load initial data via REST
  useEffect(() => {
    api.get('/api/users').then(res => {
      setStats(s => ({ ...s, totalUsers: res.data.length }))
    }).catch(() => {})
    api.get('/api/rooms').then(res => {
      setStats(s => ({ ...s, totalRooms: res.data.length }))
    }).catch(() => {})
    api.get('/api/users/online').then(res => {
      const users = Array.isArray(res.data) ? res.data : []
      setOnlineUsers(users)
      setStats(s => ({ ...s, onlineCount: users.length }))
    }).catch(() => {})
  }, [])

  // Subscribe to live updates via WebSocket
  useEffect(() => {
    if (!connected) return

    addActivity('connect', `🟢 You connected (${user.username})`)

    // Live online users
    subscribe('/topic/online-users', (users) => {
      const list = Array.isArray(users) ? users : []
      setOnlineUsers(list)
      setStats(s => ({ ...s, onlineCount: list.length }))
    })

    // Live online count
    subscribe('/topic/online-count', (count) => {
      setStats(s => ({ ...s, onlineCount: count }))
    })

    return () => {
      unsubscribe('/topic/online-users')
      unsubscribe('/topic/online-count')
    }
  }, [connected, subscribe, unsubscribe])

  const concepts = [
    { badge: 'WS Handshake', text: 'HTTP → WebSocket protocol upgrade (101 Switching Protocols)' },
    { badge: 'STOMP', text: 'Messaging protocol over WS. Frames: CONNECT, SUBSCRIBE, SEND, MESSAGE' },
    { badge: 'SockJS', text: 'Fallback transport (XHR, iframe) when native WS is unavailable' },
    { badge: 'Pub/Sub', text: '/topic/room.{id} — broadcast to ALL subscribers of a topic' },
    { badge: 'Point-to-Point', text: '/user/queue/private — deliver to ONE specific user' },
    { badge: 'JWT + WS', text: 'Token sent in STOMP CONNECT headers → validated by ChannelInterceptor' },
    { badge: 'Event Listener', text: 'SessionConnectedEvent / SessionDisconnectEvent track user presence' },
    { badge: 'Heartbeat', text: 'Keep-alive frames exchanged every 4s to detect dead connections' },
    { badge: 'Reconnect', text: 'Auto-reconnect after 5s delay if connection drops' },
    { badge: 'REST+WS', text: 'REST loads history (paginated), WebSocket delivers live updates' },
  ]

  const apiEndpoints = [
    { method: 'POST', path: '/api/auth/register', desc: 'Register new user → JWT' },
    { method: 'POST', path: '/api/auth/login', desc: 'Login → JWT token' },
    { method: 'GET', path: '/api/rooms', desc: 'List all chat rooms' },
    { method: 'GET', path: '/api/rooms/{id}/messages', desc: 'Message history (paginated)' },
    { method: 'GET', path: '/api/users/online', desc: 'Online users list' },
    { method: 'WS', path: '/ws', desc: 'WebSocket endpoint (SockJS)' },
    { method: 'SUB', path: '/topic/room.{id}', desc: 'Subscribe to room messages' },
    { method: 'SUB', path: '/topic/typing.{id}', desc: 'Subscribe to typing events' },
    { method: 'SUB', path: '/user/queue/private', desc: 'Subscribe to private messages' },
    { method: 'SEND', path: '/app/chat.send', desc: 'Send a room message' },
    { method: 'SEND', path: '/app/chat.typing', desc: 'Send typing indicator' },
    { method: 'SEND', path: '/app/chat.private', desc: 'Send private message' },
  ]

  const methodColor = {
    'POST': '#22c55e', 'GET': '#6c63ff', 'WS': '#00d2a8',
    'SUB': '#ffa040', 'SEND': '#ff4f6d',
  }

  return (
    <div className="dashboard-page">
      <h1 className="dashboard-title">📊 Live Dashboard</h1>
      <p className="dashboard-subtitle">Real-time statistics and WebSocket concept reference</p>

      {/* WS Status Banner */}
      <div className={`status-bar ${connectionStatus}`} style={{ marginBottom: 24 }}>
        <span>⚡</span>
        WebSocket: <strong>{connectionStatus.toUpperCase()}</strong>
        {connectionStatus === 'connected' && ` — Live data active`}
        {connectionStatus === 'connecting' && ` — Establishing connection...`}
        {connectionStatus === 'disconnected' && ` — Reconnecting in 5s...`}
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🟢</div>
          <div className="stat-value">{stats.onlineCount}</div>
          <div className="stat-label">Online Users</div>
          <div className="stat-live">
            <span className="online-dot" style={{ width: 6, height: 6 }} /> Live via WebSocket
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-value">{stats.totalUsers}</div>
          <div className="stat-label">Total Users</div>
          <div className="stat-live" style={{ color: 'var(--text-muted)' }}>From REST API</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💬</div>
          <div className="stat-value">{stats.totalRooms}</div>
          <div className="stat-label">Chat Rooms</div>
          <div className="stat-live" style={{ color: 'var(--text-muted)' }}>From REST API</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-value" style={{ fontSize: 22 }}>STOMP</div>
          <div className="stat-label">Protocol</div>
          <div className="stat-live">over WebSocket</div>
        </div>
      </div>

      {/* Sections */}
      <div className="dashboard-sections">
        {/* WebSocket Concepts */}
        <div className="dashboard-section">
          <div className="section-title">🎓 WebSocket Concepts Implemented</div>
          <div className="concept-list">
            {concepts.map((c, i) => (
              <div key={i} className="concept-item">
                <span className="concept-badge">{c.badge}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{c.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* API Reference + Activity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>

          {/* Live Activity Log */}
          <div className="dashboard-section">
            <div className="section-title">📡 Live Activity Log</div>
            <div className="activity-log" ref={logRef}>
              {activityLog.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '16px 0' }}>
                  {connected ? 'Watching for events...' : 'Connect WebSocket to see events'}
                </div>
              ) : (
                activityLog.map(a => (
                  <div key={a.id} className={`activity-item ${a.type}`}>
                    <span>{a.text}</span>
                    <span className="activity-time">{a.time}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Online Users */}
          <div className="dashboard-section">
            <div className="section-title">
              🟢 Online Users
              <span className="badge badge-online" style={{ marginLeft: 'auto' }}>
                {onlineUsers.length} online
              </span>
            </div>
            {onlineUsers.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No users online</div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {onlineUsers.map(u => (
                  <div key={u} className="badge badge-online">
                    <span className="online-dot" style={{ width: 6, height: 6 }} />
                    {u}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* API Endpoints Reference */}
      <div className="dashboard-section" style={{ marginTop: 'var(--space-lg)' }}>
        <div className="section-title">📋 API Endpoints Reference</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {apiEndpoints.map((ep, i) => (
            <div key={i} className="concept-item" style={{ gap: 10 }}>
              <span style={{
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10,
                fontWeight: 700,
                background: `${methodColor[ep.method]}20`,
                color: methodColor[ep.method],
                whiteSpace: 'nowrap',
                fontFamily: 'monospace'
              }}>{ep.method}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <code style={{ fontSize: 11, color: 'var(--text-primary)', fontFamily: 'monospace' }}>{ep.path}</code>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ep.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
