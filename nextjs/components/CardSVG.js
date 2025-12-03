import React from 'react'
import styled, { keyframes } from 'styled-components'

const flip = keyframes`
  0% { transform: perspective(600px) rotateY(0deg); }
  100% { transform: perspective(600px) rotateY(360deg); }
`

const CardWrap = styled.div`
  width:72px;
  height:96px;
  border-radius:8px;
  background: linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02));
  border:1px solid rgba(255,255,255,0.06);
  display:flex;
  align-items:center;
  justify-content:center;
  box-shadow: 0 6px 18px rgba(2,6,23,0.6);
  user-select:none;
  font-weight:700;
  color:${p=>p.theme.colors.text};
  font-size:18px;
  margin-right:8px;
  transform-style:preserve-3d;
  ${p=>p.animate ? `animation:${flip} 700ms ease;` : ''}
`

const Suit = styled.div`
  font-size:14px;
  color:${p=>p.suitColor || p.theme.colors.text};
  position:absolute;
  top:10px;
  left:8px;
`

const Rank = styled.div`
  font-size:22px;
`

export default function CardSVG({ rank='A', suit='♠', animate=false }){
  const suitColor = (suit === '♥' || suit === '♦') ? '#ef4444' : '#e6eef8'
  return (
    <CardWrap animate={animate} role="img" aria-label={`${rank}${suit}`}>
      <Suit suitColor={suitColor}>{suit}</Suit>
      <Rank>{rank}</Rank>
    </CardWrap>
  )
}
