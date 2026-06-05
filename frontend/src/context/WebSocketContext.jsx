import { createContext, useContext } from 'react'
import useWebSocket from '../hooks/useWebSocket'
import { useAuth } from './AuthContext'

const WebSocketContext = createContext(null)

export const WebSocketProvider = ({ children }) => {
  const { getToken } = useAuth()
  const token = getToken()
  const ws = useWebSocket(token)
  return (
    <WebSocketContext.Provider value={ws}>
      {children}
    </WebSocketContext.Provider>
  )
}

export const useWebSocketContext = () => {
  const ctx = useContext(WebSocketContext)
  if (!ctx) throw new Error('useWebSocketContext must be used within WebSocketProvider')
  return ctx
}
