import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

async function generateInvoiceNumber(): Promise<string> {
  const count = await db.bill.count()
  return `INV-${String(count + 1).padStart(6, '0')}`
}

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    const where: any = {}
    if (status) where.status = status
    if (search) {
      where.OR = [
        { patientName: { contains: search } },
        { invoiceNumber: { contains: search } },
      ]
    }

    const [bills, total] = await Promise.all([
      db.bill.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: { patient: true } }),
      db.bill.count({ where }),
    ])

    return NextResponse.json({ bills, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Bills list error:', error)
    return serverError('Failed to fetch bills')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { patientId, appointmentId, patientName, items, subtotal, tax, discount, total, status, paymentMethod, paidAmount, dueDate, notes } = body

    if (!patientName || !items || !subtotal || !total) {
      return badRequest('Patient name, items, subtotal, and total are required')
    }

    const invoiceNumber = await generateInvoiceNumber()

    const bill = await db.bill.create({
      data: {
        patientId: patientId || null,
        appointmentId: appointmentId || null,
        patientName,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        subtotal,
        tax: tax || '0',
        discount: discount || '0',
        total,
        status: status || 'pending',
        paymentMethod: paymentMethod || null,
        paidAmount: paidAmount || '0',
        dueDate: dueDate || null,
        notes: notes || null,
        invoiceNumber,
      },
    })

    return NextResponse.json({ bill }, { status: 201 })
  } catch (error) {
    console.error('Bill create error:', error)
    return serverError('Failed to create bill')
  }
}
