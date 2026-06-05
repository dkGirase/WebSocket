import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useWebSocketContext } from '../context/WebSocketContext'
import api from '../api/axios'
import RoomList from '../components/RoomList'
import MessageList from '../components/MessageList'
import MessageInput from '../components/MessageInput'
import UserList from '../components/UserList'
import TypingIndicator from '../components/TypingIndicator'

export default function ChatPage() {
  const { user, getToken } = useAuth()
  const token = getToken()

  // State
  const [rooms, setRooms] = useState([])
  const [activeRoom, setActiveRoom] = useState(null)
  const [messages, setMessages] = useState([])        // Messages for current room
  const [onlineUsers, setOnlineUsers] = useState([])
  const [typingUsers, setTypingUsers] = useState({})  // { roomId: [usernames] }
  const [allUsers, setAllUsers] = useState([])
  const [privateMode, setPrivateMode] = useState(null) // { username } for DM mode
  const [loadingHistory, setLoadingHistory] = useState(false)

  // Initialize WebSocket connection
  const { connected, connectionStatus, subscribe, unsubscribe, sendMessage } = useWebSocketContext()

  // ─── Load rooms via REST on mount ────────────────────────────────────
  useEffect(() => {
    api.get('/api/rooms').then(res => setRooms(res.data)).catch(console.error)
    api.get('/api/users').then(res => setAllUsers(res.data)).catch(console.error)
  }, [])

  const privateModeRef = useRef(privateMode)
  useEffect(() => {
    privateModeRef.current = privateMode
  }, [privateMode])

  // ─── Subscribe to global topics once WebSocket is connected ──────────
  useEffect(() => {
    if (!connected) return

    // Subscribe to live online users list
    subscribe('/topic/online-users', (users) => {
      setOnlineUsers(Array.isArray(users) ? users : [])
    })

    // Subscribe to private messages for current user
    subscribe('/user/queue/private', (msg) => {
      const currentPrivate = privateModeRef.current
      const shouldAppend = currentPrivate && (msg.senderUsername === currentPrivate.username || msg.recipientUsername === currentPrivate.username)

      if (shouldAppend) {
        setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg])
        setAllUsers(prev => prev.map(u => u.username === currentPrivate.username ? { ...u, unreadCount: 0 } : u))
        return
      }

      // If a new message arrives from another user, increment unread count
      if (msg.senderUsername !== user.username) {
        setAllUsers(prev => prev.map(u => u.username === msg.senderUsername
          ? { ...u, unreadCount: (u.unreadCount || 0) + 1 }
          : u
        ))
      }
    })

    return () => {
      unsubscribe('/topic/online-users')
      unsubscribe('/user/queue/private')
    }
  }, [connected, subscribe, unsubscribe, user.username])

  // ─── Join room: unsubscribe old, subscribe new, load history ─────────
  const joinRoom = useCallback(async (room) => {
    // Unsubscribe from previous room subscriptions
    if (activeRoom) {
      unsubscribe(`/topic/room.${activeRoom.id}`)
      unsubscribe(`/topic/typing.${activeRoom.id}`)
    }

    setActiveRoom(room)
    setPrivateMode(null)
    setMessages([])
    setTypingUsers({})

    // Load message history via REST API (paginated, last 50 messages)
    setLoadingHistory(true)
    try {
      const res = await api.get(`/api/rooms/${room.id}/messages?page=0&size=50`)
      setMessages(res.data)
    } catch (e) {
      console.error('Failed to load history:', e)
    } finally {
      setLoadingHistory(false)
    }

    // Only subscribe if WebSocket is connected
    if (connected) {
      // Subscribe to room's message topic (pub/sub)
      subscribe(`/topic/room.${room.id}`, (msg) => {
        setMessages(prev => {
          // Avoid duplicate messages
          if (prev.some(m => m.id === msg.id)) return prev
          return [...prev, msg]
        })
      })

      // Subscribe to typing indicators for this room
      subscribe(`/topic/typing.${room.id}`, (typing) => {
        setTypingUsers(prev => {
          const roomTypers = prev[room.id] || []
          if (typing.typing) {
            // Add to typing list if not already there
            if (!roomTypers.includes(typing.sender)) {
              return { ...prev, [room.id]: [...roomTypers, typing.sender] }
            }
          } else {
            // Remove from typing list
            return { ...prev, [room.id]: roomTypers.filter(u => u !== typing.sender) }
          }
          return prev
        })

        // Auto-clear typing after 3 seconds (in case stop event is missed)
        setTimeout(() => {
          setTypingUsers(prev => ({
            ...prev,
            [room.id]: (prev[room.id] || []).filter(u => u !== typing.sender)
          }))
        }, 3000)
      })

      // Send JOIN event via WebSocket
      sendMessage('/app/chat.join', { roomId: room.id })
    }
  }, [activeRoom, connected, subscribe, unsubscribe, sendMessage])

  // Re-subscribe to active room when WS reconnects
  useEffect(() => {
    if (connected && activeRoom) {
      subscribe(`/topic/room.${activeRoom.id}`, (msg) => {
        setMessages(prev => {
          if (prev.some(m => m.id === msg.id)) return prev
          return [...prev, msg]
        })
      })
      subscribe(`/topic/typing.${activeRoom.id}`, (typing) => {
        setTypingUsers(prev => {
          const roomTypers = prev[activeRoom.id] || []
          if (typing.typing) {
            if (!roomTypers.includes(typing.sender)) {
              return { ...prev, [activeRoom.id]: [...roomTypers, typing.sender] }
            }
          } else {
            return { ...prev, [activeRoom.id]: roomTypers.filter(u => u !== typing.sender) }
          }
          return prev
        })
      })
    }
  }, [connected])

  // ─── Send a chat message ─────────────────────────────────────────────
  const handleSend = useCallback((content) => {
    if (!content.trim() || !connected) return

    if (privateMode) {
      // Send private message
      sendMessage('/app/chat.private', {
        content: content.trim(),
        recipient: privateMode.username,
      })
    } else if (activeRoom) {
      // Send room message
      sendMessage('/app/chat.send', {
        roomId: activeRoom.id,
        content: content.trim(),
        messageType: 'CHAT',
      })
    }
  }, [connected, activeRoom, privateMode, sendMessage])

  // ─── Send typing indicator ────────────────────────────────────────────
  const handleTyping = useCallback((isTyping) => {
    if (!connected || !activeRoom) return
    sendMessage('/app/chat.typing', {
      roomId: activeRoom.id,
      typing: isTyping,
    })
  }, [connected, activeRoom, sendMessage])

  // ─── Open private message ─────────────────────────────────────────────
  const openPrivateChat = useCallback(async (username) => {
    if (username === user.username) return
    setActiveRoom(null)
    setPrivateMode({ username })
    setMessages([])

    // Load private message history via REST
    try {
      const res = await api.get(`/api/messages/private/${username}`)
      setMessages(res.data)
      setAllUsers(prev => prev.map(u => u.username === username ? { ...u, unreadCount: 0 } : u))
    } catch (e) {
      console.error('Failed to load private messages:', e)
    }
  }, [user.username])

  const currentTypers = activeRoom ? (typingUsers[activeRoom.id] || []).filter(u => u !== user.username) : []

  return (
    <div className="chat-layout">
      {/* Left sidebar — room list */}
      <aside className="sidebar">
        <div className="sidebar-section">
          {/* WebSocket connection status indicator */}
          <div className={`ws-status ${connectionStatus}`} style={{ marginBottom: 12 }}>
            <span style={{ fontSize: 8 }}>●</span>
            {connectionStatus === 'connected' ? 'Connected' :
             connectionStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
          </div>
          <div className="sidebar-title">Channels</div>
        </div>

        <div className="sidebar-scroll">
          <RoomList
            rooms={rooms}
            activeRoom={activeRoom}
            onSelectRoom={joinRoom}
          />

          <div style={{ padding: '12px 0 4px', borderTop: '1px solid var(--border-color)', marginTop: 8 }}>
            <div className="sidebar-title" style={{ padding: '0 4px' }}>Direct Messages</div>
          </div>

          {/* Users for DM */}
          {allUsers
            .filter(u => u.username !== user.username)
            .map(u => (
              <div
                key={u.username}
                className={`room-item ${privateMode?.username === u.username ? 'active' : ''}`}
                onClick={() => openPrivateChat(u.username)}
                id={`dm-user-${u.username}`}
              >
                <div className="user-avatar" style={{ width: 22, height: 22, fontSize: 10 }}>
                  {(u.displayName || u.username)[0].toUpperCase()}
                </div>
                <span style={{ fontSize: 13 }}>{u.displayName || u.username}</span>
                {u.unreadCount > 0 && (
                  <span className="unread-badge" style={{ marginLeft: 8, minWidth: 20, height: 20, padding: '0 8px', borderRadius: 999, background: 'var(--accent-danger)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>
                    {u.unreadCount}
                  </span>
                )}
                {onlineUsers.includes(u.username) && (
                  <span className="online-dot" style={{ marginLeft: 'auto', width: 6, height: 6 }} />
                )}
              </div>
            ))
          }
        </div>
      </aside>

      {/* Main chat area */}
      <main className="chat-area">
        {activeRoom || privateMode ? (
          <>
            {/* Chat header */}
            <div className="chat-header">
              <div className="chat-header-info">
                {activeRoom ? (
                  <>
                    <span style={{ fontSize: 20, color: 'var(--accent-primary)' }}>#</span>
                    <div>
                      <div className="chat-room-name">{activeRoom.name}</div>
                      <div className="chat-room-desc">{activeRoom.description}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="user-avatar">
                      {privateMode.username[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="chat-room-name">{privateMode.username}</div>
                      <div className="chat-room-desc">Private message</div>
                    </div>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {onlineUsers.length} online
                </span>
              </div>
            </div>

            {/* Messages */}
            {loadingHistory ? (
              <div className="loading-overlay">
                <div className="spinner" />
                <span>Loading messages...</span>
              </div>
            ) : (
              <MessageList
                messages={messages}
                currentUser={user.username}
              />
            )}

            {/* Typing indicator */}
            <TypingIndicator typingUsers={currentTypers} />

            {/* Message input */}
            <MessageInput
              onSend={handleSend}
              onTyping={handleTyping}
              disabled={!connected}
              placeholder={
                !connected ? 'Connecting to WebSocket...' :
                activeRoom ? `Message #${activeRoom.name}` : `Message ${privateMode?.username}`
              }
            />
          </>
        ) : (
          <div className="no-room-selected">
            <div className="no-room-icon">💬</div>
            <div className="no-room-text">Select a channel to start chatting</div>
            <div className="no-room-hint">← Pick a channel from the sidebar</div>
          </div>
        )}
      </main>

      {/* Right sidebar — online users */}
      <aside className="right-sidebar">
        <UserList
          users={allUsers}
          onlineUsers={onlineUsers}
          currentUser={user.username}
          onMessageUser={openPrivateChat}
        />
      </aside>
    </div>
  )
}
