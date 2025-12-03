// pages/game.js (socket client)
import { useEffect, useState } from 'react'
import io from 'socket.io-client'
import { useSession, signOut } from 'next-auth/react'
import { Container, Header, Title, Sub, Card, Button } from '../components/ui'
import CardSVG from '../components/CardSVG'

let socket = null

export default function Game(){
  const { data: session } = useSession()
  const [status, setStatus] = useState('idle')
  const [match, setMatch] = useState(null)
  const [coins, setCoins] = useState(null)

  useEffect(()=>{
    if(!session) return
    let mounted = true
    async function start(){
      // request short-lived socket token
      const r = await fetch('/api/realtime/token')
      if (!r.ok) {
        console.error('token fetch failed')
        return
      }
      const data = await r.json()
      const token = data.token
      socket = io(process.env.NEXT_PUBLIC_REALTIME_URL, { auth: { token } })

      socket.on('connect', ()=>{ console.log('socket connected', socket.id) })
      socket.on('queued', ()=> { if(mounted) setStatus('queued') })
      socket.on('match_started', ({ match: m, balances }) => {
        if(!mounted) return
        setMatch(m)
        setStatus('playing')
        const me = balances?.find(b => b.userId === session.user.id)
        if(me) setCoins(me.coins)
      })
      socket.on('match_update', m => { if(mounted) setMatch(m) })
      socket.on('balance_update', ({ userId, coins }) => {
        if(!mounted) return
        if(userId === session.user.id) setCoins(coins)
      })
      socket.on('disconnect', ()=> { if(mounted) setStatus('disconnected') })
      // automatically join queue after connect
      socket.on('connect', ()=> socket.emit('join_queue'))
    }
    start()
    return ()=> { mounted = false; socket?.disconnect() }
  }, [session])

  function hit(){
    if(!match || !socket) return
    socket.emit('action', { matchId: match.id, action: 'hit' })
  }
  function stand(){
    if(!match || !socket) return
    socket.emit('action', { matchId: match.id, action: 'stand' })
  }

  return (
    <Container>
      <Header>
        <div>
          <Title>buteene</Title>
          <Sub>Blackjack • bet 10</Sub>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: '#a8bdcf' }}>{session?.user?.name}</div>
          <div style={{ color: '#9aa9bf' }}>{coins !== null ? `${coins} coins` : '—'}</div>
          <div style={{ marginTop: 6 }}><Button onClick={()=>signOut()}>Гарах</Button></div>
        </div>
      </Header>

      {!match && <Card><h3>Тоглоход орох</h3><p>Бет: 10 coin. Та очередь-д нэмэгдлээ.</p></Card>}

      {match && (
        <Card>
          <h3>Match: {match.id}</h3>
          <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <h4>Таны картууд</h4>
              <div style={{ display: 'flex', marginTop: 8 }}>
                {match.players.find(p => p.userId === session.user.id)?.hand.map((c, i) => (
                  <CardSVG key={i} rank={c.rank} suit={['♠','♥','♦','♣'][c.suit % 4]} />
                ))}
              </div>
              <div style={{ marginTop: 12 }}>
                <Button primary onClick={hit}>Hit</Button>
                <Button onClick={stand} style={{ marginLeft: 8 }}>Stand</Button>
              </div>
            </div>

            <div style={{ width: 220 }}>
              <h4>Dealer</h4>
              <div style={{ display: 'flex', marginTop: 8 }}>
                {match.dealer.hand.map((c, i) => (
                  <CardSVG key={i} rank={c.rank} suit={['♠','♥','♦','♣'][c.suit % 4]} />
                ))}
              </div>
            </div>
          </div>

          {match.phase === 'finished' && (
            <div style={{ marginTop: 16 }}>
              <h4>Result</h4>
              <pre style={{ color: '#a8bdcf' }}>{JSON.stringify(match.result, null, 2)}</pre>
            </div>
          )}
        </Card>
      )}
    </Container>
  )
}
