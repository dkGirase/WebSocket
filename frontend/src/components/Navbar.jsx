import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isActive = (path) => location.pathname === path

  return (
    <nav className="navbar">
      {/* Brand */}
      <div className="navbar-brand">
        <span className="logo-icon">🔌</span>
        <span className="brand-text">WebShocket</span>
      </div>

      {/* Navigation links */}
      <div className="navbar-center">
        <Link
          to="/chat"
          id="nav-chat"
          className={`nav-link ${isActive('/chat') ? 'active' : ''}`}
        >
          💬 Chat
        </Link>
        <Link
          to="/dashboard"
          id="nav-dashboard"
          className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
        >
          📊 Dashboard
        </Link>
      </div>

      {/* User info + logout */}
      <div className="navbar-right">
        {user && (
          <div className="navbar-user">
            <span className="online-dot" />
            <div className="user-avatar">
              {(user.displayName || user.username)[0].toUpperCase()}
            </div>
            <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.displayName || user.username}
            </span>
          </div>
        )}
        <button
          id="logout-btn"
          className="btn btn-ghost btn-sm"
          onClick={handleLogout}
          title="Sign out"
        >
          ↩ Logout
        </button>
      </div>
    </nav>
  )
}
