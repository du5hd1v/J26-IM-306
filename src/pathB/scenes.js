export const pathBScenes = [
  {
    id: 'nallur', cut: 1, start: 0, end: 8, title: 'The royal capital', place: 'Nallur Palace Gate',
    hotspot: { id: 'gate', x: 52, y: 60, label: 'Explore the palace gate', coinId: 'setu-1' },
    fact: 'Nallur was the capital of the Jaffna Kingdom and the seat of its rulers.',
  },
  {
    id: 'court', cut: 2, start: 8, end: 16, title: 'Inside the royal court', place: "Royal Minister's Court",
    hotspot: { id: 'court', x: 48, y: 55, label: 'Explore the royal court', coinId: 'setu-2' },
    fact: 'Ministers and allies supported the kingdom. The exact age of the surviving Manthiri Manai is uncertain.',
  },
  {
    id: 'yamuna', cut: 3, start: 16, end: 24, title: 'Water and royal life', place: 'Yamuna Eri',
    hotspot: { id: 'tank', x: 58, y: 58, label: 'Explore the royal bathing tank', coinId: 'setu-3' },
    fact: "Yamuna Eri is a historic royal bathing tank associated with Jaffna's royal grounds.",
  },
  {
    id: 'coins', cut: 4, start: 24, end: 32, title: 'Symbols of the kingdom', place: 'Setu Coin Artefact',
    hotspot: { id: 'coin', x: 50, y: 54, label: 'Examine the historical coin', coinId: 'setu-4' },
    fact: 'Copper Setu coins featured royal symbols including the bull. Circulation of this exact coin type in 1618 requires verification.',
  },
  { id: 'flag', cut: 5, start: 32, end: 40, title: 'The last king', place: 'Cankili II and the Nandi Kodi' },
  { id: 'portuguese', cut: 6, start: 40, end: 45, title: 'A kingdom under threat', place: 'The Portuguese demand' },
]

export const initialPathBState = {
  phase: 'welcome', currentCut: 0, collectedCoinIds: [], visitedHotspotIds: [],
  finalDecision: null, startedAt: null, completedAt: null,
}

export function pathBReducer(state, action) {
  switch (action.type) {
    case 'BEGIN':
      return state.phase === 'welcome' ? { ...initialPathBState, phase: 'playing', startedAt: action.now } : state
    case 'VIDEO_ENDED': {
      if (state.phase !== 'playing' || action.cut !== state.currentCut) return state
      if (state.currentCut < 4) return { ...state, phase: 'hotspot' }
      if (state.currentCut === 4 && state.collectedCoinIds.length === 4) return { ...state, phase: 'flag' }
      if (state.currentCut === 5) return { ...state, phase: 'choice' }
      return state
    }
    case 'EXPLORE': {
      const scene = pathBScenes[state.currentCut]
      if (state.phase !== 'hotspot' || scene.hotspot?.id !== action.hotspotId) return state
      return { ...state, phase: 'fact', visitedHotspotIds: [...new Set([...state.visitedHotspotIds, action.hotspotId])] }
    }
    case 'COLLECT': {
      const scene = pathBScenes[state.currentCut]
      if (state.phase !== 'fact' || scene.hotspot?.coinId !== action.coinId) return state
      const collectedCoinIds = [...new Set([...state.collectedCoinIds, action.coinId])]
      return { ...state, collectedCoinIds, currentCut: state.currentCut + 1, phase: 'playing' }
    }
    case 'CONTINUE_FLAG':
      return state.phase === 'flag' && state.collectedCoinIds.length === 4
        ? { ...state, currentCut: 5, phase: 'playing' }
        : state
    case 'CHOOSE':
      return state.phase === 'choice' && ['pay', 'refuse'].includes(action.choice)
        ? { ...state, phase: 'complete', finalDecision: action.choice, completedAt: action.now }
        : state
    case 'RESTART':
      return initialPathBState
    default:
      return state
  }
}
