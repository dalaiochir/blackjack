// server/server.js
import http from 'http'
import express from 'express'
import { Server } from 'socket.io'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { createGameFromUsers, applyActionToMatch } from '../lib/gameEngine.js'

dotenv.config()
const prisma = new PrismaClient()
const app = express()
const server = http.createServer(app)
const io = new Server(server, { cors: { origin: '*' } })

// Middleware: verify short-lived socket token signed by Next.js API
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('No token provided'))
    const payload = jwt.verify(token, process.env.SOCKET_TOKEN_SECRET)
    // payload should contain { sub: userId, name: username }
    socket.user = { id: payload.sub, username: payload.name }
    next()
  } catch (err) {
    console.error('Socket auth failed', err)
    next(new Error('Authentication error'))
  }
})

const waiting = []
const matches = new Map()

io.on('connection', socket => {
  console.log('socket connected', socket.id, socket.user?.username)

  socket.on('join_queue', async () => {
    // push to waiting
    waiting.push({ socket, userId: socket.user.id, username: socket.user.username })
    socket.emit('queued')
    // if two players available -> create match
    if (waiting.length >= 2) {
      const a = waiting.shift()
      const b = waiting.shift()
      const match = createGameFromUsers([{ id: a.userId, username: a.username }, { id: b.userId, username: b.username }])
      matches.set(match.id, match)

      // persist match and MatchPlayers (Prisma)
      await prisma.match.create({
        data: {
          id: match.id,
          state: JSON.stringify(match),
          status: 'playing',
          players: {
            create: match.players.map(p => ({ userId: p.userId, bet: 10 }))
          }
        }
      })

      // Deduct bets from users and notify balances
      for (const p of match.players) {
        const u = await prisma.user.findUnique({ where: { id: p.userId } })
        const newCoins = Math.max(0, u.coins - 10)
        await prisma.user.update({ where: { id: p.userId }, data: { coins: newCoins } })
      }

      // join sockets to room
      a.socket.join(match.id)
      b.socket.join(match.id)

      // emit match_started and balances
      const balances = []
      for (const p of match.players) {
        const u = await prisma.user.findUnique({ where: { id: p.userId } })
        balances.push({ userId: p.userId, coins: u.coins })
      }
      io.to(match.id).emit('match_started', { match, balances })
    }
  })

  socket.on('action', async ({ matchId, action }) => {
    try {
      const match = matches.get(matchId)
      if (!match) return socket.emit('error', 'match not found')
      const r = applyActionToMatch(match, socket.user.id, action)
      matches.set(matchId, r.match)
      // persist snapshot
      await prisma.match.update({ where: { id: matchId }, data: { state: JSON.stringify(r.match), status: r.match.phase } })

      // if finished -> compute payouts and update DB balances
      if (r.match.phase === 'finished') {
        for (const p of r.match.players) {
          const outcome = r.match.result[p.userId].outcome // 'win'/'lose'/'push'
          let delta = 0
          if (outcome === 'win') delta = 10
          else if (outcome === 'push') delta = 10
          const u = await prisma.user.findUnique({ where: { id: p.userId } })
          const newCoins = u.coins + delta
          await prisma.user.update({ where: { id: p.userId }, data: { coins: newCoins } })
          await prisma.matchPlayer.updateMany({ where: { matchId: matchId, userId: p.userId }, data: { result: outcome } })
          io.to(matchId).emit('balance_update', { userId: p.userId, coins: newCoins })
        }
      }

      io.to(matchId).emit('match_update', r.match)
    } catch (err) {
      console.error('action error', err)
      socket.emit('error', 'server error')
    }
  })

  socket.on('disconnect', () => {
    // remove from waiting queue if present
    for (let i = 0; i < waiting.length; i++) {
      if (waiting[i].socket.id === socket.id) waiting.splice(i, 1)
    }
  })
})

const PORT = process.env.PORT || 4000
server.listen(PORT, () => console.log('Realtime server listening on', PORT))
