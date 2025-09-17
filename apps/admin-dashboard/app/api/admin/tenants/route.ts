import { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!authHeader) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const token = authHeader.split(' ')[1]
  try {
    await jwtVerify(token!, new TextEncoder().encode(process.env.JWT_SECRET!))
    // Fetch tenants from Latch auth service
    const res = await fetch(`${process.env.LATCH_API_URL}/v1/admin/tenants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    const tenants = await res.json()
    return Response.json(tenants)
  } catch (err) {
    return Response.json({ error: 'Invalid token' }, { status: 401 })
  }
}