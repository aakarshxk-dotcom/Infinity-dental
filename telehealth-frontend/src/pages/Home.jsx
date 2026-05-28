import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Video, Calendar, Shield, ArrowRight } from 'lucide-react'

export default function Home() {
  const { user } = useAuth()

  return (
    <div>
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm mb-6">
              <Video className="w-4 h-4" />
              Telehealth Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              Virtual Dental Care<br />
              <span className="text-primary-200">From Anywhere</span>
            </h1>
            <p className="text-lg text-primary-100 mb-8 max-w-xl mx-auto">
              Connect with Dr. Dubey via secure video consultations. Book appointments, 
              attend live sessions, and manage your dental health online.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Link to="/dashboard" className="inline-flex items-center gap-2 bg-white text-primary-700 px-6 py-3 rounded-xl font-semibold hover:bg-primary-50 transition-colors">
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="inline-flex items-center gap-2 bg-white text-primary-700 px-6 py-3 rounded-xl font-semibold hover:bg-primary-50 transition-colors">
                    Get Started <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/login" className="inline-flex items-center gap-2 bg-white/10 text-white px-6 py-3 rounded-xl font-semibold hover:bg-white/20 transition-colors border border-white/20">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="card p-8 text-center">
            <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Calendar className="w-7 h-7 text-primary-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Book Appointments</h3>
            <p className="text-gray-500 text-sm">Schedule dental consultations at your convenience. Choose date and time that works for you.</p>
          </div>
          <div className="card p-8 text-center">
            <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Video className="w-7 h-7 text-primary-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Live Video Calls</h3>
            <p className="text-gray-500 text-sm">Secure real-time video consultations with your dentist. High-quality audio and video.</p>
          </div>
          <div className="card p-8 text-center">
            <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Shield className="w-7 h-7 text-primary-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Secure & Private</h3>
            <p className="text-gray-500 text-sm">End-to-end encrypted communications. Your health data is protected and confidential.</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-400">
          &copy; {new Date().getFullYear()} PerioCare Telehealth. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
