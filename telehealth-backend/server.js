require('dotenv').config()
const express = require('express')
const http = require('http')
const mongoose = require('mongoose')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const { Server } = require('socket.io')
const { setupSocket } = require('./socket')
const User = require('./models/User')

const authRoutes = require('./routes/auth')
const appointmentRoutes = require('./routes/appointments')
const roomRoutes = require('./routes/rooms')

const app = express()
const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
})

app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}))
app.use(express.json())

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many requests, please try again later' },
})

app.use('/api/auth', authLimiter)

app.use('/api/auth', authRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/rooms', roomRoutes)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

setupSocket(io)

async function seedAdminIfNeeded() {
  const existing = await User.findOne({ email: 'dubeyperiodontist@gmail.com' })
  if (!existing) {
    await User.create({
      name: 'Dr. Dubey',
      email: 'dubeyperiodontist@gmail.com',
      password: '1234567****####',
      role: 'admin',
    })
    console.log('Admin user seeded')
  }
}

const PORT = process.env.PORT || 5000

async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI)
    console.log('Connected to MongoDB')

    await seedAdminIfNeeded()

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
      console.log(`Signaling server ready for WebRTC connections`)
    })
  } catch (err) {
    console.error('Failed to start server:', err)
    process.exit(1)
  }
}

start()
