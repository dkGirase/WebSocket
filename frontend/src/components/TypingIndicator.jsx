/**
 * TypingIndicator — Shows "X is typing..." with animated dots.
 *
 * This is a transient real-time event from WebSocket.
 * It is NOT stored in the database — only broadcast as a live event.
 *
 * @param {Array<string>} typingUsers - List of usernames currently typing
 */
export default function TypingIndicator({ typingUsers }) {
  if (!typingUsers || typingUsers.length === 0) {
    return <div className="typing-indicator" />
  }

  const getText = () => {
    if (typingUsers.length === 1) return `${typingUsers[0]} is typing`
    if (typingUsers.length === 2) return `${typingUsers[0]} and ${typingUsers[1]} are typing`
    return `${typingUsers.length} people are typing`
  }

  return (
    <div className="typing-indicator">
      <div className="typing-dots">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
      <span>{getText()}</span>
    </div>
  )
}
