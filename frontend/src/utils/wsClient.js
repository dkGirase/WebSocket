import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

/**
 * ================================================================
 * WebSocket Client Factory — STOMP over SockJS
 * ================================================================
 *
 * CONCEPT: STOMP (Simple Text Oriented Messaging Protocol)
 * STOMP is a simple text-based messaging protocol that provides
 * an interoperable wire format for messaging. It's like HTTP for
 * messaging — defines commands (CONNECT, SUBSCRIBE, SEND, etc.)
 *
 * CONCEPT: SockJS
 * SockJS is a JavaScript library that provides a WebSocket-like
 * API but falls back to other transports (HTTP streaming, long
 * polling) when WebSocket is not available. This ensures cross-
 * browser and cross-firewall compatibility.
 *
 * Connection Flow:
 * 1. SockJS creates WebSocket connection to /ws
 * 2. STOMP CONNECT frame is sent with JWT in headers
 * 3. Server validates JWT via WebSocketAuthInterceptor
 * 4. STOMP CONNECTED frame received — connection ready
 * 5. Client can now SUBSCRIBE and SEND messages
 *
 * ================================================================
 *
 * @param {string} token - JWT token for authentication
 * @returns {Client} Configured STOMP client (NOT activated yet)
 */
export const createStompClient = (token) => {
  const client = new Client({
    // SockJS factory function — creates the underlying transport
    webSocketFactory: () => new SockJS('http://localhost:8080/ws'),

    // STOMP CONNECT headers — this is how we send JWT to the server
    // The WebSocketAuthInterceptor on the backend reads this header
    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },

    // Auto-reconnect after 5 seconds if connection drops
    // This demonstrates the reconnection concept
    reconnectDelay: 5000,

    // Heartbeat — keep-alive frames exchanged every 4 seconds
    // If server doesn't receive heartbeat, it knows the client disconnected
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,

    // Debug logging — shows all STOMP frames in the console
    // Remove or set to null in production
    debug: (str) => {
      if (import.meta.env.DEV) {
        console.log('%c[STOMP]', 'color: #6c63ff; font-weight: bold', str)
      }
    },
  })

  return client
}
