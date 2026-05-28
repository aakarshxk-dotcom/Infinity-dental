import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { password: _, ...userWithoutPassword } = user
    return Response.json({ user: userWithoutPassword })
  } catch (error) {
    console.error('Admin me error:', error)
    return serverError('Failed to get user')
  }
}
