const express = require('express')
const validator = require('validator')
const Appointment = require('../models/Appointment')
const auth = require('../middleware/auth')
const admin = require('../middleware/admin')

const router = express.Router()

router.post('/start', auth, admin, async (req, res) => {
  try {
    const { appointmentId } = req.body

    if (!appointmentId) {
      return res.status(400).json({ error: 'appointmentId is required' })
    }
    if (!validator.isMongoId(appointmentId)) {
      return res.status(400).json({ error: 'Invalid appointment ID' })
    }

    const appointment = await Appointment.findById(appointmentId).populate('patientId', 'name email')

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' })
    }

    if (appointment.status !== 'confirmed') {
      return res.status(400).json({ error: 'Appointment must be confirmed first' })
    }

    if (!appointment.roomId) {
      return res.status(400).json({ error: 'No room ID assigned. Confirm the appointment first.' })
    }

    res.json({
      roomId: appointment.roomId,
      patientName: appointment.patientId?.name || 'Unknown',
      patientEmail: appointment.patientId?.email || '',
      date: appointment.date,
      time: appointment.time,
    })
  } catch (error) {
    console.error('Start room error:', error)
    res.status(500).json({ error: 'Failed to start room' })
  }
})

router.get('/:roomId', auth, async (req, res) => {
  try {
    const { roomId } = req.params

    const appointment = await Appointment.findOne({ roomId }).populate('patientId', 'name email')

    if (!appointment) {
      return res.status(404).json({ error: 'Room not found' })
    }

    const isAdmin = req.user.role === 'admin'
    const isOwner = appointment.patientId?._id.toString() === req.user._id.toString()

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ error: 'Access denied' })
    }

    res.json({
      roomId: appointment.roomId,
      appointmentId: appointment._id,
      patientName: appointment.patientId?.name || 'Unknown',
      patientEmail: appointment.patientId?.email || '',
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
      isAdmin,
      isOwner,
    })
  } catch (error) {
    console.error('Get room error:', error)
    res.status(500).json({ error: 'Failed to fetch room' })
  }
})

module.exports = router
