import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

export const createStompClient = (token) => {
  const client = new Client({
    // SockJS factory function — creates the underlying transport
    webSocketFactory: () => new SockJS(import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws'),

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
