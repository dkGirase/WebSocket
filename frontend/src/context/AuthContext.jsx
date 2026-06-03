import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Load auth state from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('ws_token')
    const savedUser = localStorage.getItem('ws_user')
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch {
        localStorage.removeItem('ws_token')
        localStorage.removeItem('ws_user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (username, password) => {
    const res = await api.post('/api/auth/login', { username, password })
    const { token, ...userData } = res.data
    localStorage.setItem('ws_token', token)
    localStorage.setItem('ws_user', JSON.stringify(userData))
    setUser(userData)
    return res.data
  }

  const register = async (username, password, displayName) => {
    const res = await api.post('/api/auth/register', { username, password, displayName })
    const { token, ...userData } = res.data
    localStorage.setItem('ws_token', token)
    localStorage.setItem('ws_user', JSON.stringify(userData))
    setUser(userData)
    return res.data
  }

  const logout = () => {
    localStorage.removeItem('ws_token')
    localStorage.removeItem('ws_user')
    setUser(null)
  }

  const getToken = () => localStorage.getItem('ws_token')

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, getToken }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
