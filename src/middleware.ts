import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/admin')) {
    const adminToken = request.cookies.get('admin_token')?.value
    if (!adminToken) {
      const loginUrl = new URL('/admin', request.url)
      return NextResponse.redirect(loginUrl)
    }
    try {
      const decoded = JSON.parse(Buffer.from(adminToken, 'base64').toString('utf-8'))
      if (!decoded.exp || Date.now() > decoded.exp) {
        const loginUrl = new URL('/admin', request.url)
        const response = NextResponse.redirect(loginUrl)
        response.cookies.set('admin_token', '', { maxAge: 0, path: '/' })
        return response
      }
    } catch {
      const loginUrl = new URL('/admin', request.url)
      const response = NextResponse.redirect(loginUrl)
      response.cookies.set('admin_token', '', { maxAge: 0, path: '/' })
      return response
    }
  }

  if (pathname.startsWith('/my-courses')) {
    const sessionToken = request.cookies.get('next-auth.session-token')?.value
    const secureToken = request.cookies.get('__Secure-next-auth.session-token')?.value
    if (!sessionToken && !secureToken) {
      const loginUrl = new URL('/courses', request.url)
      loginUrl.searchParams.set('signin', 'required')
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/my-courses/:path*', '/dashboard/:path*'],
}