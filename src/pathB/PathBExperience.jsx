import { useEffect, useReducer, useRef, useState } from 'react'
import historicalVideo from '../assets/khadai-traditional-intro.mp4'
import { initialPathBState, pathBReducer, pathBScenes } from './scenes.js'
import { clearResearchEvents, logResearchEvent } from './researchEvents.js'
import './pathB.css'

function CoinCounter({ count }) {
  return <div className="coin-counter" aria-label={`${count} of 4 Setu coins collected`}><span className="coin-symbol">SETU</span><strong>{count}/4</strong></div>
}

function SegmentedVideo({ scene, onEnded }) {
  const ref = useRef(null)
  const ended = useRef(false)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    ended.current = false
    setStatus('loading')
    const video = ref.current
    if (!video) return
    const begin = async () => {
      video.currentTime = scene.start
      try { await video.play(); setStatus('playing') } catch { setStatus('blocked') }
    }
    if (video.readyState >= 1) begin()
    else video.addEventListener('loadedmetadata', begin, { once: true })
    return () => video.removeEventListener('loadedmetadata', begin)
  }, [scene])

  const finish = () => {
    if (ended.current) return
    ended.current = true
    ref.current?.pause()
    onEnded()
  }

  return <div className="video-layer">
    <video ref={ref} src={historicalVideo} playsInline preload="metadata"
      onTimeUpdate={event => { if (event.currentTarget.currentTime >= scene.end) finish() }}
      onError={() => setStatus('error')} aria-label={`Cut ${scene.cut}: ${scene.place}`} />
    {status === 'loading' && <div className="media-message">Preparing historical footage…</div>}
    {status === 'blocked' && <button className="media-message media-action" onClick={() => ref.current?.play().then(() => setStatus('playing')).catch(() => setStatus('error'))}>Play Cut {scene.cut}</button>}
    {status === 'error' && <div className="media-message media-fallback"><strong>Historical footage unavailable</strong><span>{scene.place}</span><button onClick={finish}>Continue with story</button></div>}
  </div>
}

function FrozenFrame({ scene }) {
  const ref = useRef(null)
  const seek = () => { if (ref.current) ref.current.currentTime = Math.max(scene.start, scene.end - 0.08) }
  return <video ref={ref} className="frozen-frame" src={historicalVideo} muted playsInline preload="metadata" onLoadedMetadata={seek} aria-hidden="true" />
}

export default function PathBExperience({ onExit }) {
  const [state, dispatch] = useReducer(pathBReducer, initialPathBState)
  const scene = pathBScenes[state.currentCut]
  const elapsed = () => state.startedAt ? Date.now() - state.startedAt : 0
  const event = details => logResearchEvent({ cutId: scene?.id, ...details, elapsedMs: elapsed() })

  const begin = () => { clearResearchEvents(); const now = Date.now(); dispatch({ type: 'BEGIN', now }); logResearchEvent({ eventType: 'session_started', cutId: 'nallur', elapsedMs: 0 }); logResearchEvent({ eventType: 'video_started', cutId: 'nallur', elapsedMs: 0 }) }
  const videoEnded = () => { dispatch({ type: 'VIDEO_ENDED', cut: state.currentCut }); event({ eventType: 'video_ended' }); if (state.currentCut === 4) event({ eventType: 'flag_unlocked' }) }
  const collect = () => { event({ eventType: 'coin_collected', hotspotId: scene.hotspot.id }); dispatch({ type: 'COLLECT', coinId: scene.hotspot.coinId }); event({ eventType: 'video_started', cutId: pathBScenes[state.currentCut + 1]?.id }) }
  const restart = () => { clearResearchEvents(); dispatch({ type: 'RESTART' }) }

  if (state.phase === 'welcome') return <main className="path-b page path-b-welcome"><div className="path-b-emblem">IV</div><p className="path-b-kicker">KADHAI · Path B</p><h1>Journey into the<br />Jaffna Kingdom</h1><p className="path-b-place">Nallur · 1618</p><p>Discover the royal capital, collect four Setu coins, and face a decision grounded in history.</p><button className="path-b-primary" onClick={begin}>Begin Journey <span>→</span></button></main>

  if (state.phase === 'complete') {
    const chosePay = state.finalDecision === 'pay'
    return <main className="path-b page path-b-complete"><div className="path-b-emblem">✓</div><p className="path-b-kicker">Journey complete</p><h1>History remembers<br />what followed.</h1><p>You chose <strong>{chosePay ? 'Pay Tribute' : 'Refuse Tribute'}</strong>. {chosePay ? 'This was a hypothetical choice.' : ''} The documented outcome remains that Cankili II refused Portuguese tribute before the conquest of Jaffna in 1619.</p><div className="completion-stats"><span><b>4/4</b> Setu coins</span><span><b>{Math.max(1, Math.round((state.completedAt - state.startedAt) / 1000))}s</b> elapsed</span></div><div className="path-b-actions"><button className="path-b-primary" onClick={restart}>Restart</button><button className="path-b-secondary" onClick={onExit}>Continue</button></div></main>
  }

  return <main className="path-b page path-b-player">
    <header className="player-header"><div><p className="path-b-kicker">Cut {scene.cut} of 6</p><h1>{scene.title}</h1></div><CoinCounter count={state.collectedCoinIds.length} /></header>
    <div className="cut-progress" aria-label={`Story progress, cut ${scene.cut} of 6`}><i style={{ width: `${(scene.cut / 6) * 100}%` }} /></div>
    <section className="story-viewport" aria-label={scene.place}>
      {state.phase === 'playing' && <SegmentedVideo scene={scene} onEnded={videoEnded} />}
      {state.phase !== 'playing' && <FrozenFrame scene={scene} />}
      <div className="viewport-shade" aria-hidden="true" />
      <div className="scene-caption"><span>{scene.place}</span><strong>Jaffna Kingdom · 1618</strong></div>
      {state.phase === 'hotspot' && <button className="heritage-hotspot" style={{ left: `${scene.hotspot.x}%`, top: `${scene.hotspot.y}%` }} onClick={() => { dispatch({ type: 'EXPLORE', hotspotId: scene.hotspot.id }); event({ eventType: 'hotspot_opened', hotspotId: scene.hotspot.id }) }} aria-label={scene.hotspot.label}><i>+</i><span>{scene.hotspot.label}</span></button>}
      {state.phase === 'fact' && <div className="fact-backdrop"><section className="fact-card" role="dialog" aria-modal="true" aria-labelledby="fact-title"><div className="coin-large">SETU</div><p className="path-b-kicker">Heritage discovery</p><h2 id="fact-title">{scene.place}</h2><p>{scene.fact}</p><small>Prototype historical label · adviser review recommended</small><button autoFocus className="path-b-primary" onClick={collect}>Collect Setu Coin <span>+1</span></button></section></div>}
      {state.phase === 'flag' && <div className="fact-backdrop"><section className="fact-card flag-card" role="dialog" aria-modal="true" aria-labelledby="flag-title"><div className="nandi-flag" aria-hidden="true"><span>♉</span></div><p className="path-b-kicker">Royal banner unlocked · 4/4</p><h2 id="flag-title">Nandi Kodi</h2><p>You recovered all four Setu coins. This banner is an artistic reconstruction inspired by the kingdom’s bull symbolism.</p><button autoFocus className="path-b-primary" onClick={() => { dispatch({ type: 'CONTINUE_FLAG' }); event({ eventType: 'video_started', cutId: 'portuguese' }) }}>Continue Story <span>→</span></button></section></div>}
      {state.phase === 'choice' && <div className="fact-backdrop"><section className="fact-card choice-card" role="dialog" aria-modal="true" aria-labelledby="choice-title"><p className="path-b-kicker">The Portuguese demand</p><h2 id="choice-title">What would you do?</h2><p>The final outcome is documented history. Your choice records your response; it does not create an alternate past.</p><div className="choice-buttons"><button autoFocus onClick={() => { dispatch({ type: 'CHOOSE', choice: 'pay', now: Date.now() }); event({ eventType: 'choice_selected', choice: 'pay' }); event({ eventType: 'session_completed', choice: 'pay' }) }}>Pay Tribute<span>A hypothetical path</span></button><button onClick={() => { dispatch({ type: 'CHOOSE', choice: 'refuse', now: Date.now() }); event({ eventType: 'choice_selected', choice: 'refuse' }); event({ eventType: 'session_completed', choice: 'refuse' }) }}>Refuse Tribute<span>The documented decision</span></button></div></section></div>}
    </section>
    <p className="player-hint">{state.phase === 'playing' ? 'Watch the story unfold' : state.phase === 'hotspot' ? 'A heritage clue has appeared' : 'Explore the historical record'}</p>
  </main>
}
