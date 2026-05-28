require('dotenv').config()
const mongoose = require('mongoose')
const User = require('./models/User')

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI)
    console.log('Connected to MongoDB')

    const existingAdmin = await User.findOne({ email: 'dubeyperiodontist@gmail.com' })
    if (!existingAdmin) {
      await User.create({
        name: 'Dr. Dubey',
        email: 'dubeyperiodontist@gmail.com',
        password: '1234567****####',
        role: 'admin',
      })
      console.log('Admin user seeded successfully')
      console.log('Email: dubeyperiodontist@gmail.com')
      console.log('Password: 1234567****####')
    } else {
      console.log('Admin user already exists')
    }

    await mongoose.disconnect()
    process.exit(0)
  } catch (err) {
    console.error('Seed error:', err)
    process.exit(1)
  }
}

seedAdmin()
