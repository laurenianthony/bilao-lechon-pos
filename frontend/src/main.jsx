import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LogOut, UserCheck } from 'lucide-react'
import './index.css'
import App from './App.jsx'
import LoginScreen from './components/LoginScreen.jsx'
import { fetchCurrentUser, getStoredToken, logoutUser, setStoredToken } from './api/client.js'

function AuthGate() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setChecking(false)
      return
    }

    fetchCurrentUser()
      .then((currentUser) => setUser(currentUser))
      .catch(() => setStoredToken(null))
      .finally(() => setChecking(false))
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('orderflow:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('orderflow:unauthorized', handleUnauthorized)
  }, [])

  const handleLogout = async () => {
    await logoutUser()
    setUser(null)
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center text-sm text-stone-500">
        Checking session...
      </div>
    )
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />
  }

  return (
    <div>
      <div className="bg-stone-900 text-stone-200 text-xs px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>
            Signed in as <strong className="text-white font-semibold">{user.name}</strong> ({user.email})
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 text-stone-300 hover:text-white font-medium transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </button>
      </div>
      <App />
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthGate />
  </StrictMode>
)