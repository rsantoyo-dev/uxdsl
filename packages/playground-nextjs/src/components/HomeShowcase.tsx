'use client'

import { useState } from 'react'
import { Check, Heart, MapPin, Minus, Plus } from 'lucide-react'

const tones = ['primary', 'secondary', 'info', 'success']

export default function HomeShowcase() {
  const [level, setLevel] = useState(4)
  const [tone, setTone] = useState(tones[0])
  const [liked, setLiked] = useState(false)

  return (
    <div className="showcase" role="group" aria-label="Try changing the card’s padding and accent">
      <div className={`postcard postcard--${tone}`} data-level={level}>
        <div className="postcard__art">
          <svg className="alpine" aria-hidden="true" viewBox="0 0 640 386" preserveAspectRatio="xMidYMid slice">
            <use href="/alpine-lake.svg#alpine-lake" />
          </svg>
        </div>
        <div className="postcard__body">
          <div>
            <h2>Alpine escape</h2>
            <p><MapPin size={16} aria-hidden="true" /> Dolomites, Italy</p>
          </div>
          <button type="button" className="postcard__like" aria-label="Like Alpine escape"
            aria-pressed={liked} onClick={() => setLiked(!liked)}>
            <Heart size={23} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="pin pin--space">
        <button type="button" aria-label="Decrease card padding" disabled={level === 1} onClick={() => setLevel(level - 1)}><Minus size={16}/></button>
        <code aria-live="polite">density(<b>{level}</b>)</code>
        <button type="button" aria-label="Increase card padding" disabled={level === 6} onClick={() => setLevel(level + 1)}><Plus size={16}/></button>
      </div>
      <div className="pin pin--tone" role="group" aria-label="Card accent">
        <code>palette(<b>{tone}</b>)</code>
        <div className="pin__colors">
          {tones.map(name => <button key={name} type="button" className={`postcard--${name}`}
            title={`palette(${name}.main)`} aria-label={`Use ${name} accent`} aria-pressed={tone === name}
            onClick={() => setTone(name)}>{tone === name && <Check size={16} strokeWidth={3}/>}</button>)}
        </div>
      </div>
    </div>
  )
}
