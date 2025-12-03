Buteene - Realtime server + Next.js changes bundle

Contents:
- server/: Express + Socket.IO realtime server (Railway/Render deploy)
- nextjs/: Next.js changes (pages/api/realtime/token.js, pages/game.js update, components/CardSVG.js)
- lib/gameEngine.js : shared game logic

Quick start (local):
1. Run Postgres and set DATABASE_URL for both Next.js and server.
2. From repo root, run `npx prisma migrate dev` and `npx prisma generate`.
3. Start the realtime server:
   cd server
   npm install
   npm run dev
4. Start Next.js app (root):
   npm install
   npm run dev
5. Register two users, open in two browsers and visit /game.

Deployment:
- Deploy Next.js to Vercel, set env vars:
  NEXTAUTH_URL, NEXTAUTH_SECRET, DATABASE_URL, SOCKET_TOKEN_SECRET, NEXT_PUBLIC_REALTIME_URL
- Deploy server to Railway/Render, set env vars:
  DATABASE_URL, SOCKET_TOKEN_SECRET, PORT
"# blackjack" 
