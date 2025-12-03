import { v4 as uuidv4 } from 'uuid'

export function newDeck(){
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
  const deck = []
  for(let s=0;s<4;s++){
    for(let r=0;r<ranks.length;r++) deck.push({ suit: s, rank: ranks[r] })
  }
  for(let i=deck.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1))
    const t = deck[i]; deck[i]=deck[j]; deck[j]=t
  }
  return deck
}

export function handValue(hand){
  let total=0, aces=0
  for(const c of hand){
    if(c.rank==='A'){ aces++; total+=11 }
    else if(['J','Q','K'].includes(c.rank)) total+=10
    else total+=parseInt(c.rank)
  }
  while(total>21 && aces>0){ total-=10; aces-- }
  return total
}

export function createGameFromUsers(users){
  const deck = newDeck()
  const match = {
    id: uuidv4(),
    deck,
    players: users.map(u=>({ userId: u.id, username: u.username, hand: [], bet: 10, stood: false })),
    dealer: { hand: [] },
    phase: 'playing',
    result: null
  }
  for(let i=0;i<2;i++){
    for(const p of match.players) p.hand.push(deck.pop())
    match.dealer.hand.push(deck.pop())
  }
  return match
}

export function applyActionToMatch(match, userId, action){
  const player = match.players.find(p=>p.userId===userId)
  if(!player) return { ok:false, error:'player not in match' }
  if(action === 'hit'){
    player.hand.push(match.deck.pop())
    if(handValue(player.hand) > 21) player.stood = true
  }else if(action === 'stand'){
    player.stood = true
  }
  if(match.players.every(p => p.stood || handValue(p.hand) > 21)){
    while(handValue(match.dealer.hand) < 17) match.dealer.hand.push(match.deck.pop())
    const dealerVal = handValue(match.dealer.hand)
    match.result = {}
    for(const p of match.players){
      const val = handValue(p.hand)
      let outcome = 'push'
      if(val > 21) outcome = 'lose'
      else if(dealerVal > 21) outcome = 'win'
      else if(val > dealerVal) outcome = 'win'
      else if(val < dealerVal) outcome = 'lose'
      match.result[p.userId] = { player: val, dealer: dealerVal, outcome }
    }
    match.phase = 'finished'
  }
  return { ok:true, match }
}
