import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Video, LogOut, User, Shield, Menu, X } from 'lucide-react'
import { useState } from 'react'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center">
              <Video className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">PerioCare</span>
          </Link>

          <div className="hidden md:flex items-center gap-4">
            <Link to="/" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Home</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Dashboard</Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Admin</Link>
                )}
                <div className="flex items-center gap-3 ml-4 pl-4 border-l border-gray-200">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-primary-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-700">{user.name}</span>
                  </div>
                  <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-red-600 transition-colors">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm !py-2 !px-4">Login</Link>
                <Link to="/signup" className="btn-primary text-sm !py-2 !px-4">Sign Up</Link>
              </>
            )}
          </div>

          <button className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden pb-4 border-t border-gray-100 pt-4 space-y-2">
            <Link to="/" className="block text-sm text-gray-600 py-2" onClick={() => setMobileOpen(false)}>Home</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="block text-sm text-gray-600 py-2" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="block text-sm text-gray-600 py-2" onClick={() => setMobileOpen(false)}>Admin</Link>
                )}
                <button onClick={() => { handleLogout(); setMobileOpen(false) }} className="block text-sm text-red-600 py-2">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="block text-sm text-gray-600 py-2" onClick={() => setMobileOpen(false)}>Login</Link>
                <Link to="/signup" className="block text-sm text-gray-600 py-2" onClick={() => setMobileOpen(false)}>Sign Up</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
