/**
 * UserList — Right sidebar showing all users with their online status.
 * Online users are tracked via WebSocket connect/disconnect events.
 *
 * @param {Array} users - All registered users
 * @param {Array<string>} onlineUsers - Usernames of currently online users
 * @param {string} currentUser - The logged-in user's username
 * @param {Function} onMessageUser - Open private chat with a user
 */
export default function UserList({ users, onlineUsers, currentUser, onMessageUser }) {
  const online = users.filter(u => onlineUsers.includes(u.username))
  const offline = users.filter(u => !onlineUsers.includes(u.username))

  const renderUser = (user) => {
    const isOnline = onlineUsers.includes(user.username)
    const isSelf = user.username === currentUser

    return (
      <div
        key={user.username}
        className="user-item"
        id={`user-list-${user.username}`}
        onClick={() => !isSelf && onMessageUser?.(user.username)}
        title={isSelf ? 'This is you' : `Message ${user.displayName || user.username}`}
        style={{ cursor: isSelf ? 'default' : 'pointer' }}
      >
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <div className="user-avatar" style={{
            width: 26,
            height: 26,
            fontSize: 11,
            background: isSelf ? 'linear-gradient(135deg, var(--accent-secondary), #00a87a)' : undefined
          }}>
            {(user.displayName || user.username)[0].toUpperCase()}
          </div>
          {/* Online status dot */}
          <span style={{
            position: 'absolute',
            bottom: -1,
            right: -1,
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: isOnline ? 'var(--accent-success)' : 'var(--text-muted)',
            border: '1.5px solid var(--bg-secondary)',
            boxShadow: isOnline ? '0 0 4px var(--accent-success)' : 'none'
          }} />
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <div className={`user-item-name ${isOnline ? 'online' : ''}`} style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {user.displayName || user.username}
            {isSelf && <span style={{ color: 'var(--text-muted)', fontSize: 11, marginLeft: 4 }}>(you)</span>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Online users */}
      <div style={{ marginBottom: 12 }}>
        <div className="sidebar-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="online-dot" style={{ width: 6, height: 6 }} />
          Online — {online.length}
        </div>
        {online.map(renderUser)}
      </div>

      {/* Offline users */}
      {offline.length > 0 && (
        <div>
          <div className="sidebar-title" style={{ color: 'var(--text-muted)' }}>
            Offline — {offline.length}
          </div>
          {offline.map(renderUser)}
        </div>
      )}

      {users.length === 0 && (
        <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '8px 0' }}>
          No users yet
        </div>
      )}
    </div>
  )
}
