import { NextResponse } from 'next/server'
import { serverError } from '@/lib/auth'

export async function POST() {
  try {
    const response = NextResponse.json({ message: 'Logged out successfully' })

    response.cookies.set('admin_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      sameSite: 'lax',
      maxAge: 0,
    })

    return response
  } catch (error) {
    console.error('Admin logout error:', error)
    return serverError('Failed to logout')
  }
}
