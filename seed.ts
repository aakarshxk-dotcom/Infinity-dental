import { PrismaClient, AppointmentStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ─── Admin User ────────────────────────────────────────────────────────
  const adminEmail = process.env.ADMIN_EMAIL || 'dubeyperiodontist@gmail.com'
  const adminPassword = process.env.ADMIN_PASSWORD || '12345678****####'
  const adminName = process.env.ADMIN_NAME || 'Dr. Abhishek Kumar Dubey'

  const existingAdmin = await prisma.adminUser.findUnique({ where: { email: adminEmail } })
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10)
    await prisma.adminUser.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
      },
    })
    console.log(`  ✅ Admin user created: ${adminEmail}`)
  } else {
    console.log(`  ℹ️  Admin user already exists: ${adminEmail}`)
  }

  // ─── Services ────────────────────────────────────────────────────────
  const servicesData = [
    {
      name: 'Dental Implants',
      slug: 'dental-implants',
      description:
        'Our dental implant solutions provide permanent, natural-looking tooth replacements using the latest titanium and zirconia implant systems. With over 15 years of experience and a 98% success rate, we restore your smile with precision and care. Our implants are designed to fuse with your jawbone, providing a stable foundation that looks and functions just like natural teeth.',
      shortDescription:
        'Permanent tooth replacement with titanium implants — 98% success rate.',
      price: '₹25,000 - ₹45,000',
      icon: 'Implant',
      features:
        'Titanium & Zirconia Options,Single Tooth & Full Arch,Immediate Loading Available,10-Year Warranty,CT-Guided Precision Placement,Painless Procedure',
      isActive: true,
      order: 1,
    },
    {
      name: 'Basal Implants',
      slug: 'basal-implants',
      description:
        'Basal implants are the revolutionary solution for patients with severe bone loss who were previously told they cannot get implants. These cortically anchored implants engage the dense basal bone, eliminating the need for bone grafting. Walk in with missing teeth and walk out with a full set of fixed teeth — all in just 3 days!',
      shortDescription:
        'Fixed teeth in 3 days — even with severe bone loss. No grafting needed.',
      price: '₹30,000 - ₹50,000',
      icon: 'Bone',
      features:
        'No Bone Grafting Required,Teeth in 3 Days,Immediate Loading,Suitable for Low Bone Density,Single Visit Procedure,Lifetime Durability',
      isActive: true,
      order: 2,
    },
    {
      name: 'Full Mouth Rehabilitation',
      slug: 'full-mouth-rehabilitation',
      description:
        'Transform your entire smile with our comprehensive full mouth rehabilitation program. We combine implants, crowns, veneers, and advanced occlusal planning to completely restore your oral health, function, and aesthetics. Our multidisciplinary approach ensures every tooth is perfectly aligned, functional, and beautiful.',
      shortDescription:
        'Complete smile transformation combining implants, crowns, and advanced planning.',
      price: '₹2,50,000 - ₹8,00,000',
      icon: 'Smile',
      features:
        'Complete Oral Restoration,Custom Treatment Plan,Digital Smile Design,Multi-Visit Procedure,Bite Optimization,Premium Materials',
      isActive: true,
      order: 3,
    },
    {
      name: 'Smile Makeover',
      slug: 'smile-makeover',
      description:
        'Achieve the smile of your dreams with our signature smile makeover service. Using a combination of porcelain veneers, composite bonding, gum contouring, and teeth whitening, we craft a radiant smile that complements your facial features. Every smile is digitally designed before treatment begins so you can preview your new look.',
      shortDescription:
        'Design your dream smile with veneers, bonding, and digital preview.',
      price: '₹50,000 - ₹3,00,000',
      icon: 'Sparkles',
      features:
        'Digital Smile Preview,Porcelain Veneers,Gum Contouring,Teeth Whitening,Composite Bonding,Personalized Design',
      isActive: true,
      order: 4,
    },
    {
      name: 'Root Canal Treatment',
      slug: 'root-canal-treatment',
      description:
        'Save your natural tooth with our painless root canal treatment using advanced rotary endodontics and microscope-assisted precision. Our single-visit RCT procedure eliminates infection while preserving your tooth structure. With modern anesthesia and techniques, root canal treatment at Infinity India is virtually pain-free.',
      shortDescription:
        'Painless, single-visit root canal with microscope precision.',
      price: '₹6,000 - ₹15,000',
      icon: 'Syringe',
      features:
        'Single Visit Procedure,Microscope-Assisted,Rotary Endodontics,Painless Treatment,Tooth Preservation,Same-Day Crown Available',
      isActive: true,
      order: 5,
    },
    {
      name: 'Cosmetic Dentistry',
      slug: 'cosmetic-dentistry',
      description:
        'Enhance the beauty of your smile with our comprehensive cosmetic dentistry services. From dental bonding and tooth-colored fillings to gum depigmentation and tooth reshaping, we offer a full spectrum of aesthetic treatments. Our cosmetic specialists use the latest materials and techniques for results that look naturally stunning.',
      shortDescription:
        'Aesthetic dental treatments for a naturally stunning smile.',
      price: '₹5,000 - ₹1,50,000',
      icon: 'Paintbrush',
      features:
        'Tooth-Colored Fillings,Dental Bonding,Gum Depigmentation,Tooth Reshaping,Enamel Contouring,Smile Design Consultation',
      isActive: true,
      order: 6,
    },
    {
      name: 'Teeth Whitening',
      slug: 'teeth-whitening',
      description:
        'Brighten your smile by up to 8 shades with our professional teeth whitening treatments. We offer both in-office laser whitening for instant results and custom take-home kits for gradual brightening. Our whitening gels are enamel-safe and sensitivity-free, giving you a dazzling smile without discomfort.',
      shortDescription:
        'Up to 8 shades brighter — professional laser whitening in one visit.',
      price: '₹8,000 - ₹25,000',
      icon: 'Sun',
      features:
        'Laser Whitening,Take-Home Kits,8 Shades Brighter,Enamel-Safe Formula,Sensitivity-Free,Long-Lasting Results',
      isActive: true,
      order: 7,
    },
    {
      name: 'Digital Smile Designing',
      slug: 'digital-smile-designing',
      description:
        'Experience the future of dentistry with our Digital Smile Designing service. Using advanced 3D scanning, AI-assisted analysis, and CAD/CAM technology, we design your perfect smile digitally before any treatment begins. See your new smile in a virtual preview and make adjustments until it is exactly what you envision.',
      shortDescription:
        '3D virtual smile preview with AI-assisted design before treatment.',
      price: '₹15,000 - ₹50,000',
      icon: 'Monitor',
      features:
        '3D Facial Scanning,AI Smile Analysis,Virtual Smile Preview,CAD/CAM Technology,Custom Smile Blueprint,Reversible Planning',
      isActive: true,
      order: 8,
    },
    {
      name: 'Guided Implant Surgery',
      slug: 'guided-implant-surgery',
      description:
        'The most precise implant placement possible with our computer-guided surgery system. Using 3D CBCT scans and surgical guides printed specifically for your jaw anatomy, we place implants with sub-millimeter accuracy. This minimally invasive approach means less pain, faster healing, and predictable outcomes every time.',
      shortDescription:
        'Sub-millimeter implant accuracy with 3D-printed surgical guides.',
      price: '₹35,000 - ₹60,000',
      icon: 'Target',
      features:
        '3D CBCT Scanning,Custom Surgical Guides,Minimally Invasive,Sub-Millimeter Accuracy,Faster Healing,Predictable Results',
      isActive: true,
      order: 9,
    },
  ]

  console.log('  📦 Creating services...')
  for (const service of servicesData) {
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: service,
      create: service,
    })
  }
  console.log(`  ✅ ${servicesData.length} services created`)

  // ─── Testimonials ────────────────────────────────────────────────────
  const testimonialsData = [
    {
      patientName: 'Priya Sharma',
      rating: 5,
      review:
        'I was terrified of getting dental implants, but Dr. Mehta and the team made the entire process painless and comfortable. My new teeth look and feel completely natural. I can eat all my favorite foods again! The clinic is state-of-the-art and the staff is incredibly warm and caring.',
      treatment: 'Dental Implants',
      isActive: true,
    },
    {
      patientName: 'Rajesh Gupta',
      rating: 5,
      review:
        'After being told by three other dentists that I needed bone grafting, I came to Infinity India for basal implants. Within 3 days, I had a full set of fixed teeth! No bone grafting, no long waiting period. This clinic is truly a game-changer for people like me with severe bone loss.',
      treatment: 'Basal Implants',
      isActive: true,
    },
    {
      patientName: 'Ananya Iyer',
      rating: 5,
      review:
        'The smile makeover I received exceeded all my expectations. The digital smile design preview was spot-on — what I saw on the screen is exactly what I got. My porcelain veneers are stunning and look completely natural. I cannot stop smiling! Thank you, Infinity India!',
      treatment: 'Smile Makeover',
      isActive: true,
    },
    {
      patientName: 'Vikram Patel',
      rating: 4,
      review:
        'I had a root canal that I was dreading, but the single-visit procedure was quick and absolutely painless. The microscope-assisted treatment gave me confidence that everything was done precisely. I was back to work the same afternoon. Highly recommend!',
      treatment: 'Root Canal Treatment',
      isActive: true,
    },
    {
      patientName: 'Meera Krishnan',
      rating: 5,
      review:
        'The teeth whitening results are incredible — 7 shades brighter in just one session! The laser whitening was quick and I experienced zero sensitivity afterwards. My smile has never looked this good. The team really cares about patient comfort and results.',
      treatment: 'Teeth Whitening',
      isActive: true,
    },
    {
      patientName: 'Suresh Reddy',
      rating: 5,
      review:
        'Full mouth rehabilitation at Infinity India changed my life. I had been struggling with broken and missing teeth for years. The comprehensive treatment plan was clearly explained, and the results are phenomenal. I feel 20 years younger! The entire team is professional and compassionate.',
      treatment: 'Full Mouth Rehabilitation',
      isActive: true,
    },
  ]

  console.log('  📦 Creating testimonials...')
  for (const testimonial of testimonialsData) {
    await prisma.testimonial.create({
      data: testimonial,
    })
  }
  console.log(`  ✅ ${testimonialsData.length} testimonials created`)

  // ─── Doctor Schedules (Mon-Sat, 9AM-7PM) ────────────────────────────
  const scheduleData = [
    { dayOfWeek: 1, startTime: '09:00', endTime: '19:00', isAvailable: true }, // Monday
    { dayOfWeek: 2, startTime: '09:00', endTime: '19:00', isAvailable: true }, // Tuesday
    { dayOfWeek: 3, startTime: '09:00', endTime: '19:00', isAvailable: true }, // Wednesday
    { dayOfWeek: 4, startTime: '09:00', endTime: '19:00', isAvailable: true }, // Thursday
    { dayOfWeek: 5, startTime: '09:00', endTime: '19:00', isAvailable: true }, // Friday
    { dayOfWeek: 6, startTime: '09:00', endTime: '14:00', isAvailable: true }, // Saturday (half day)
    { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isAvailable: false }, // Sunday (closed)
  ]

  console.log('  📦 Creating doctor schedules...')
  for (const schedule of scheduleData) {
    await prisma.doctorSchedule.create({
      data: schedule,
    })
  }
  console.log(`  ✅ ${scheduleData.length} schedule entries created`)

  // ─── Sample Appointments ─────────────────────────────────────────────
  const appointmentsData = [
    {
      patientName: 'Arjun Malhotra',
      patientEmail: 'arjun.malhotra@gmail.com',
      patientPhone: '+91 98765 43210',
      service: 'Dental Implants',
      date: '2026-03-10',
      timeSlot: '10:00 AM - 10:30 AM',
      status: AppointmentStatus.CONFIRMED,
      notes: 'Requires single tooth implant for lower right molar.',
    },
    {
      patientName: 'Kavita Desai',
      patientEmail: 'kavita.desai@yahoo.com',
      patientPhone: '+91 87654 32109',
      service: 'Smile Makeover',
      date: '2026-03-11',
      timeSlot: '11:00 AM - 11:30 AM',
      status: AppointmentStatus.PENDING,
      notes: 'Interested in porcelain veneers for front teeth.',
    },
    {
      patientName: 'Deepak Nair',
      patientEmail: 'deepak.nair@outlook.com',
      patientPhone: '+91 76543 21098',
      service: 'Root Canal Treatment',
      date: '2026-03-09',
      timeSlot: '02:00 PM - 02:30 PM',
      status: AppointmentStatus.COMPLETED,
      notes: 'RCT completed for upper left premolar. Follow-up scheduled.',
    },
    {
      patientName: 'Sunita Joshi',
      patientEmail: 'sunita.joshi@gmail.com',
      patientPhone: '+91 65432 10987',
      service: 'Teeth Whitening',
      date: '2026-03-12',
      timeSlot: '03:00 PM - 03:30 PM',
      status: AppointmentStatus.CONFIRMED,
      notes: 'Opting for laser whitening. No prior sensitivity issues.',
    },
    {
      patientName: 'Rohit Singh',
      patientEmail: 'rohit.singh@hotmail.com',
      patientPhone: '+91 54321 09876',
      service: 'Basal Implants',
      date: '2026-03-08',
      timeSlot: '09:00 AM - 09:30 AM',
      status: AppointmentStatus.CANCELLED,
      notes: 'Patient rescheduled due to travel. New appointment TBD.',
    },
  ]

  console.log('  📦 Creating sample appointments...')
  for (const appointment of appointmentsData) {
    await prisma.appointment.create({
      data: appointment,
    })
  }
  console.log(`  ✅ ${appointmentsData.length} sample appointments created`)

  console.log('\n🎉 Seeding completed successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
