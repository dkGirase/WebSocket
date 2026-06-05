import { useState, useEffect, useRef, useCallback } from 'react'
import { createStompClient } from '../utils/wsClient'

const useWebSocket = (token) => {
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState('disconnected') // 'disconnected' | 'connecting' | 'connected'

  const clientRef = useRef(null)
  // Track active subscriptions by destination path
  const subscriptionsRef = useRef({})

  useEffect(() => {
    if (!token) return

    setConnectionStatus('connecting')
    const client = createStompClient(token)

    /**
     * Called when STOMP CONNECTED frame is received.
     * Connection is now fully established and ready.
     */
    client.onConnect = (frame) => {
      console.log('✅ STOMP Connected:', frame.headers?.server)
      setConnected(true)
      setConnectionStatus('connected')
      setError(null)
    }

    /**
     * Called when the WebSocket is disconnected.
     * @stomp/stompjs will auto-reconnect after reconnectDelay.
     */
    client.onDisconnect = () => {
      console.log('🔴 STOMP Disconnected')
      setConnected(false)
      setConnectionStatus('disconnected')
    }

    /**
     * Called on STOMP protocol errors (not WebSocket errors).
     * e.g., authentication failure, subscription errors.
     */
    client.onStompError = (frame) => {
      const errMsg = frame.headers?.message || 'STOMP error occurred'
      console.error('❌ STOMP Error:', errMsg)
      setError(errMsg)
      setConnectionStatus('disconnected')
    }

    /**
     * Called on WebSocket-level errors (connection refused, network error).
     */
    client.onWebSocketError = (event) => {
      console.error('❌ WebSocket Error:', event)
      setError('WebSocket connection failed')
      setConnectionStatus('disconnected')
    }

    // Activate the connection (performs HTTP → WebSocket upgrade)
    client.activate()
    clientRef.current = client

    // Cleanup: deactivate connection when component unmounts or token changes
    return () => {
      console.log('🧹 Cleaning up WebSocket connection')
      // Unsubscribe all active subscriptions
      Object.values(subscriptionsRef.current).forEach(sub => {
        try { sub.unsubscribe() } catch (e) { /* ignore */ }
      })
      subscriptionsRef.current = {}
      client.deactivate()
      setConnected(false)
      setConnectionStatus('disconnected')
    }
  }, [token])


  const subscribe = useCallback((destination, callback) => {
    if (!clientRef.current?.connected) {
      console.warn('Cannot subscribe — WebSocket not connected')
      return null
    }

    // Prevent duplicate subscriptions
    if (subscriptionsRef.current[destination]) {
      subscriptionsRef.current[destination].unsubscribe()
    }

    const sub = clientRef.current.subscribe(destination, (stompMessage) => {
      try {
        const body = JSON.parse(stompMessage.body)
        callback(body)
      } catch (e) {
        // Handle non-JSON messages (e.g., plain text)
        callback(stompMessage.body)
      }
    })

    subscriptionsRef.current[destination] = sub
    console.log(`📢 Subscribed to: ${destination}`)
    return sub
  }, [])

  
  const unsubscribe = useCallback((destination) => {
    if (subscriptionsRef.current[destination]) {
      subscriptionsRef.current[destination].unsubscribe()
      delete subscriptionsRef.current[destination]
      console.log(`🚫 Unsubscribed from: ${destination}`)
    }
  }, [])

  const sendMessage = useCallback((destination, body) => {
    if (!clientRef.current?.connected) {
      console.warn('Cannot send — WebSocket not connected')
      return false
    }

    clientRef.current.publish({
      destination,
      body: JSON.stringify(body),
    })
    return true
  }, [])

  return {
    connected,
    connectionStatus,
    error,
    subscribe,
    unsubscribe,
    sendMessage,
    client: clientRef.current,
  }
}

export default useWebSocket
