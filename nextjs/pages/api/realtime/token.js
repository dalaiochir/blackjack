// pages/api/realtime/token.js
import jwt from 'jsonwebtoken'
import { getToken } from 'next-auth/jwt'

export default async function handler(req, res) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  if (!token) return res.status(401).json({ error: 'Not authenticated' })
  // payload: sub (user id), name (username)
  const payload = { sub: token.sub, name: token.name || token.email || token.username }
  // short-lived: 60s
  const socketToken = jwt.sign(payload, process.env.SOCKET_TOKEN_SECRET, { expiresIn: '60s' })
  res.json({ token: socketToken })
}
