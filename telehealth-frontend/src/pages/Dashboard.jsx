import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Calendar, Clock, Video, Loader2, Plus, ArrowRight, User, Mail } from 'lucide-react'

export default function Dashboard() {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ date: '', time: '', reason: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api.get('/api/appointments')
      .then(res => setAppointments(res.data.appointments))
      .catch(() => toast.error('Failed to load appointments'))
      .finally(() => setLoading(false))
  }, [])

  const handleBook = async (e) => {
    e.preventDefault()
    if (!form.date || !form.time || !form.reason) {
      toast.error('Please fill all fields')
      return
    }
    setSubmitting(true)
    try {
      const res = await api.post('/api/appointments', form)
      setAppointments(prev => [res.data.appointment, ...prev])
      setShowForm(false)
      setForm({ date: '', time: '', reason: '' })
      toast.success('Appointment booked! Awaiting confirmation.')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to book appointment')
    } finally { setSubmitting(false) }
  }

  const statusBadge = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      confirmed: 'bg-green-100 text-green-800 border-green-200',
      completed: 'bg-blue-100 text-blue-800 border-blue-200',
    }
    return <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[status] || 'bg-gray-100 text-gray-800'}`}>{status}</span>
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="card p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center">
            <User className="w-7 h-7 text-primary-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{user?.name}</h1>
            <p className="text-sm text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3" />{user?.email}</p>
          </div>
          <div className="ml-auto">
            {statusBadge(user?.role === 'admin' ? 'confirmed' : 'pending')}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Your Appointments</h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-sm !py-2 flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Book New
        </button>
      </div>

      {showForm && (
        <div className="card p-6 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">Book an Appointment</h3>
          <form onSubmit={handleBook} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}
                  className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                <input type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })}
                  className="input-field" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Visit</label>
              <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}
                rows={3} className="input-field" placeholder="Describe your dental concern..." required />
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary text-sm flex items-center gap-1">
                {submitting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                {submitting ? 'Booking...' : 'Book Appointment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 text-primary-600 animate-spin" /></div>
      ) : appointments.length === 0 ? (
        <div className="card p-12 text-center">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No appointments yet. Book your first consultation!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map(apt => (
            <div key={apt._id} className="card p-4 flex items-center justify-between gap-4 hover:shadow transition-shadow">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-primary-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 text-sm truncate">{apt.reason}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{apt.date}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{apt.time}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {statusBadge(apt.status)}
                {apt.status === 'confirmed' && apt.roomId && (
                  <Link to={`/room/${apt.roomId}`}
                    className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-medium hover:bg-green-200 transition-colors">
                    <Video className="w-3 h-3" /> Join
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
