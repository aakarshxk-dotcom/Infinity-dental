import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

function randomPrice(min: number, max: number): string {
  return (Math.random() * (max - min) + min).toFixed(2)
}

const serviceNames = [
  'Dental Checkup', 'Teeth Cleaning', 'Root Canal', 'Crown & Bridge',
  'Teeth Whitening', 'Dental Implant', 'Tooth Extraction', 'Braces',
  'Veneers', 'Gum Treatment', 'Denture Fitting', 'Smile Makeover',
]

const staffRoles = ['dentist', 'hygienist', 'assistant', 'receptionist', 'manager']
const departments = ['General Dentistry', 'Orthodontics', 'Cosmetic', 'Implantology', 'Surgery']

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const count = await db.service.count()
    if (count > 0) {
      return Response.json({ message: 'Database already has data. Delete existing data first if you want to re-seed.' })
    }

    await db.doctorSchedule.createMany({
      data: dayNames.map((_, i) => ({
        dayOfWeek: i,
        startTime: i === 0 ? '10:00' : '09:00',
        endTime: i === 0 ? '14:00' : '18:00',
        isAvailable: i !== 0,
      })),
    })

    const services = await Promise.all(
      serviceNames.map((name, i) =>
        db.service.create({
          data: {
            name,
            slug: name.toLowerCase().replace(/\s+/g, '-'),
            description: `Professional ${name.toLowerCase()} service provided by our expert dental team.`,
            shortDescription: `Expert ${name.toLowerCase()} care.`,
            price: randomPrice(500, 15000),
            category: ['general', 'implant', 'cosmetic', 'orthodontic', 'surgery'][i % 5],
            isActive: true,
            order: i,
          },
        })
      )
    )

    const staffData = [
      { name: 'Dr. Abhishek Dubey', email: 'dubey@infinitydental.com', role: 'dentist', department: 'Implantology' },
      { name: 'Dr. Priya Sharma', email: 'priya@infinitydental.com', role: 'dentist', department: 'Cosmetic' },
      { name: 'Dr. Rahul Verma', email: 'rahul@infinitydental.com', role: 'dentist', department: 'Orthodontics' },
      { name: 'Neha Gupta', email: 'neha@infinitydental.com', role: 'hygienist', department: 'General Dentistry' },
      { name: 'Amit Singh', email: 'amit@infinitydental.com', role: 'assistant', department: 'Surgery' },
      { name: 'Sneha Patel', email: 'sneha@infinitydental.com', role: 'receptionist', department: 'General Dentistry' },
    ]

    await Promise.all(
      staffData.map((s) =>
        db.staff.create({
          data: {
            ...s,
            phone: `+91-9${String(Math.floor(Math.random() * 1000000000)).padStart(9, '0')}`,
            joinDate: '2024-01-15',
            salary: String(Math.floor(Math.random() * 80000) + 30000),
            isActive: true,
          },
        })
      )
    )

    const patientData = [
      { name: 'Ravi Kumar', email: 'ravi@example.com', phone: '+91-9876543210' },
      { name: 'Anita Desai', email: 'anita@example.com', phone: '+91-9876543211' },
      { name: 'Vikram Patel', email: 'vikram@example.com', phone: '+91-9876543212' },
      { name: 'Sunita Reddy', email: 'sunita@example.com', phone: '+91-9876543213' },
      { name: 'Arjun Nair', email: 'arjun@example.com', phone: '+91-9876543214' },
      { name: 'Deepa Sharma', email: 'deepa@example.com', phone: '+91-9876543215' },
      { name: 'Manish Gupta', email: 'manish@example.com', phone: '+91-9876543216' },
      { name: 'Kavita Singh', email: 'kavita@example.com', phone: '+91-9876543217' },
    ]

    const patients = await Promise.all(
      patientData.map((p) =>
        db.patient.create({
          data: {
            ...p,
            age: Math.floor(Math.random() * 50) + 20,
            gender: ['Male', 'Female'][Math.floor(Math.random() * 2)],
            address: 'Mumbai, Maharashtra',
            bloodGroup: ['A+', 'B+', 'O+', 'AB+'][Math.floor(Math.random() * 4)],
            status: 'active',
          },
        })
      )
    )

    const statuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']
    const appointments = await Promise.all(
      Array.from({ length: 15 }, (_, i) =>
        db.appointment.create({
          data: {
            patientId: patients[i % patients.length].id,
            patientName: patients[i % patients.length].name,
            patientEmail: patients[i % patients.length].email,
            patientPhone: patients[i % patients.length].phone,
            service: serviceNames[i % serviceNames.length],
            date: `2026-0${(i % 9) + 1}-${String((i % 28) + 1).padStart(2, '0')}`,
            timeSlot: `${String(9 + (i % 8)).padStart(2, '0')}:00`,
            status: statuses[i % statuses.length] as any,
          },
        })
      )
    )

    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        db.bill.create({
          data: {
            patientId: patients[i].id,
            patientName: patients[i].name,
            items: JSON.stringify([{ name: serviceNames[i], price: randomPrice(500, 5000), qty: 1 }]),
            subtotal: '2500',
            tax: '450',
            total: '2950',
            status: i % 2 === 0 ? 'paid' : 'pending',
            invoiceNumber: `INV-${String(i + 1).padStart(6, '0')}`,
          },
        })
      )
    )

    await db.websiteContent.createMany({
      data: [
        { section: 'hero', title: 'Your Smile, Our Passion', subtitle: 'Advanced dental care with a gentle touch', content: JSON.stringify({ tagline: 'Book your appointment today' }) },
        { section: 'about', title: 'About Infinity Dental', content: JSON.stringify({ story: 'Leading dental clinic with state-of-the-art facilities.' }) },
        { section: 'services', title: 'Our Services', content: JSON.stringify({ description: 'Comprehensive dental care under one roof.' }) },
        { section: 'contact', title: 'Contact Us', content: JSON.stringify({ address: 'Mumbai, India', phone: '+91-9876543200' }) },
      ],
    })

    await db.notification.createMany({
      data: [
        { title: 'Welcome', message: 'Infinity Dental CMS is ready!', type: 'success' },
        { title: 'New Appointment', message: 'You have new appointments to review.', type: 'info' },
      ],
    })

    return NextResponse.json({ message: 'Database seeded successfully!' })
  } catch (error) {
    console.error('Seed error:', error)
    return serverError('Failed to seed database')
  }
}
