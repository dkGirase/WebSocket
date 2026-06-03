import { useEffect, useRef } from 'react'

/**
 * MessageList — Renders the chat message feed.
 *
 * Features:
 * - Auto-scrolls to bottom on new messages
 * - Different styles for own messages vs others
 * - System messages (JOIN/LEAVE) styled differently
 * - Animated new message appearance
 */
export default function MessageList({ messages, currentUser }) {
  const bottomRef = useRef(null)

  // Auto-scroll to the latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const formatTime = (sentAt) => {
    if (!sentAt) return ''
    const date = new Date(sentAt)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getAvatarLetter = (name) => {
    return (name || '?')[0].toUpperCase()
  }

  if (messages.length === 0) {
    return (
      <div className="messages-container empty-messages">
        <div className="empty-messages-icon">💬</div>
        <div className="empty-messages-text">No messages yet</div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Be the first to say something!
        </div>
      </div>
    )
  }

  return (
    <div className="messages-container" id="messages-container">
      {messages.map((msg, index) => {
        const isOwn = msg.senderUsername === currentUser
        const isSystem = msg.messageType === 'JOIN' || msg.messageType === 'LEAVE'
        const isPrivate = msg.messageType === 'PRIVATE'

        // System message (JOIN / LEAVE)
        if (isSystem) {
          return (
            <div key={msg.id || index} className="message-system">
              {msg.messageType === 'JOIN' ? '🟢' : '🔴'} {msg.content}
            </div>
          )
        }

        return (
          <div
            key={msg.id || index}
            className={`message-item ${isOwn ? 'own-message' : ''} animate-fade-in`}
            id={`message-${msg.id}`}
          >
            {/* Avatar */}
            {!isOwn && (
              <div className="message-avatar">
                {getAvatarLetter(msg.senderDisplayName || msg.senderUsername)}
              </div>
            )}

            {/* Message content */}
            <div className="message-content">
              <div className="message-header">
                {!isOwn && (
                  <span className="message-sender">
                    {msg.senderDisplayName || msg.senderUsername}
                  </span>
                )}
                {isOwn && <span className="message-sender">You</span>}
                <span className="message-time">{formatTime(msg.sentAt)}</span>
                {isPrivate && (
                  <span style={{
                    fontSize: 10,
                    padding: '1px 6px',
                    borderRadius: 99,
                    background: 'rgba(0,210,168,0.1)',
                    color: 'var(--accent-secondary)',
                    border: '1px solid rgba(0,210,168,0.2)'
                  }}>DM</span>
                )}
              </div>
              <div className="message-bubble">
                {msg.content}
              </div>
            </div>

            {/* Own message avatar */}
            {isOwn && (
              <div className="message-avatar" style={{
                background: 'linear-gradient(135deg, var(--accent-secondary), #00a87a)'
              }}>
                {getAvatarLetter(msg.senderDisplayName || msg.senderUsername)}
              </div>
            )}
          </div>
        )
      })}
      {/* Invisible element to scroll into */}
      <div ref={bottomRef} />
    </div>
  )
}
