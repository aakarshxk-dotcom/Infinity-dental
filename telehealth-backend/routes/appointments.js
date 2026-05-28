const express = require('express')
const validator = require('validator')
const { v4: uuidv4 } = require('uuid')
const Appointment = require('../models/Appointment')
const User = require('../models/User')
const auth = require('../middleware/auth')
const admin = require('../middleware/admin')

const router = express.Router()

router.get('/', auth, async (req, res) => {
  try {
    let appointments
    if (req.user.role === 'admin') {
      appointments = await Appointment.find().populate('patientId', 'name email').sort({ createdAt: -1 })
    } else {
      appointments = await Appointment.find({ patientId: req.user._id })
        .populate('patientId', 'name email')
        .sort({ createdAt: -1 })
    }
    res.json({ appointments })
  } catch (error) {
    console.error('Get appointments error:', error)
    res.status(500).json({ error: 'Failed to fetch appointments' })
  }
})

router.post('/', auth, async (req, res) => {
  try {
    const { date, time, reason } = req.body

    if (!date || !time || !reason) {
      return res.status(400).json({ error: 'Date, time, and reason are required' })
    }
    if (reason.length < 5) {
      return res.status(400).json({ error: 'Reason must be at least 5 characters' })
    }

    const adminUser = await User.findOne({ role: 'admin' })
    if (!adminUser) {
      return res.status(500).json({ error: 'No admin user found. Run seed first.' })
    }

    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId: adminUser._id,
      date,
      time,
      reason,
    })

    res.status(201).json({ appointment })
  } catch (error) {
    console.error('Create appointment error:', error)
    res.status(500).json({ error: 'Failed to create appointment' })
  }
})

router.put('/:id', auth, admin, async (req, res) => {
  try {
    const { id } = req.params

    if (!validator.isMongoId(id)) {
      return res.status(400).json({ error: 'Invalid appointment ID' })
    }

    const appointment = await Appointment.findById(id)
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' })
    }

    if (appointment.status === 'confirmed') {
      return res.status(400).json({ error: 'Appointment is already confirmed' })
    }

    appointment.status = 'confirmed'
    appointment.roomId = uuidv4()
    await appointment.save()

    res.json({ appointment })
  } catch (error) {
    console.error('Update appointment error:', error)
    res.status(500).json({ error: 'Failed to update appointment' })
  }
})

module.exports = router
