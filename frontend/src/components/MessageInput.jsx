import { useState, useRef, useCallback, useEffect } from 'react'

/**
 * MessageInput — Chat message composer with typing detection.
 *
 * Typing Indicator Logic:
 * - Fires onTyping(true) when user starts typing
 * - Fires onTyping(false) after 2s of inactivity (debounce)
 * - Sends message on Enter (not Shift+Enter which adds newline)
 */
export default function MessageInput({ onSend, onTyping, disabled, placeholder }) {
  const [content, setContent] = useState('')
  const typingTimerRef = useRef(null)
  const isTypingRef = useRef(false)
  const textareaRef = useRef(null)

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    }
  }, [])

  const handleChange = useCallback((e) => {
    setContent(e.target.value)

    // Typing indicator logic
    if (!isTypingRef.current && e.target.value.length > 0) {
      // Started typing
      isTypingRef.current = true
      onTyping?.(true)
    }

    // Reset the stop-typing timer
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)

    typingTimerRef.current = setTimeout(() => {
      // Stopped typing
      if (isTypingRef.current) {
        isTypingRef.current = false
        onTyping?.(false)
      }
    }, 2000)

    // If field is cleared, immediately stop typing
    if (e.target.value.length === 0) {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      isTypingRef.current = false
      onTyping?.(false)
    }
  }, [onTyping])

  const handleSend = useCallback(() => {
    if (!content.trim() || disabled) return

    // Stop typing indicator
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    if (isTypingRef.current) {
      isTypingRef.current = false
      onTyping?.(false)
    }

    onSend(content.trim())
    setContent('')

    // Refocus input after send
    setTimeout(() => textareaRef.current?.focus(), 0)
  }, [content, disabled, onSend, onTyping])

  const handleKeyDown = (e) => {
    // Enter = send, Shift+Enter = newline
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="message-input-area">
      <div className="message-input-wrapper">
        <textarea
          ref={textareaRef}
          id="message-input"
          className="message-input-field"
          rows={1}
          placeholder={placeholder || 'Type a message...'}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        <button
          id="send-message-btn"
          className="send-btn"
          onClick={handleSend}
          disabled={!content.trim() || disabled}
          title="Send message (Enter)"
          aria-label="Send message"
        >
          ➤
        </button>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, paddingLeft: 4 }}>
        Press <kbd style={{
          padding: '1px 5px',
          background: 'var(--bg-tertiary)',
          border: '1px solid var(--border-color)',
          borderRadius: 3,
          fontSize: 10
        }}>Enter</kbd> to send • <kbd style={{
          padding: '1px 5px',
          background: 'var(--bg-tertiary)',
          border: '1px solid var(--border-color)',
          borderRadius: 3,
          fontSize: 10
        }}>Shift+Enter</kbd> for new line
      </div>
    </div>
  )
}
