import mongoose from 'mongoose'

const MONGO_URI = process.env.MONGO_URI || ''

let mongoConnected = false

export async function connectMongo() {
  if (mongoConnected) return
  if (!MONGO_URI) return
  try {
    await mongoose.connect(MONGO_URI)
    mongoConnected = true
    console.log('MongoDB connected (alongside Prisma/SQLite)')
  } catch (err) {
    console.warn('MongoDB connection failed (Prisma/SQLite still works):', (err as Error).message)
  }
}

export const UserModel = mongoose.models.User || mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  googleId: { type: String, default: null },
  image: { type: String },
  role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' },
}, { timestamps: true }))

export const AppointmentModel = mongoose.models.Appointment || mongoose.model('Appointment', new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  patientName: { type: String, required: true },
  patientEmail: { type: String, required: true },
  patientPhone: { type: String, required: true },
  service: { type: String, required: true },
  date: { type: String, required: true },
  timeSlot: { type: String, required: true },
  status: { type: String, enum: ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'], default: 'PENDING' },
  type: { type: String, default: 'in-person' },
  notes: { type: String },
  isEmergency: { type: Boolean, default: false },
  roomId: { type: String },
}, { timestamps: true }))

export { mongoose }
