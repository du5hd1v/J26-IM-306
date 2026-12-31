import { describe, expect, it } from 'vitest'
import { initialPathBState, pathBReducer, pathBScenes } from '../src/pathB/scenes.js'

const reduce = (state, action) => pathBReducer(state, action)

function collectCurrentCoin(state) {
  const scene = pathBScenes[state.currentCut]
  state = reduce(state, { type: 'VIDEO_ENDED', cut: state.currentCut })
  state = reduce(state, { type: 'EXPLORE', hotspotId: scene.hotspot.id })
  return reduce(state, { type: 'COLLECT', coinId: scene.hotspot.coinId })
}

describe('Path B story engine', () => {
  it('collects each Setu coin only once and advances through four discoveries', () => {
    let state = reduce(initialPathBState, { type: 'BEGIN', now: 100 })
    for (let index = 0; index < 4; index += 1) state = collectCurrentCoin(state)
    expect(state.collectedCoinIds).toEqual(['setu-1', 'setu-2', 'setu-3', 'setu-4'])
    expect(state.currentCut).toBe(4)
    const duplicate = reduce(state, { type: 'COLLECT', coinId: 'setu-4' })
    expect(duplicate.collectedCoinIds).toHaveLength(4)
  })

  it('unlocks the flag only after all four coins', () => {
    let incomplete = reduce(initialPathBState, { type: 'BEGIN', now: 100 })
    incomplete = { ...incomplete, currentCut: 4 }
    expect(reduce(incomplete, { type: 'VIDEO_ENDED', cut: 4 }).phase).toBe('playing')

    let complete = reduce(initialPathBState, { type: 'BEGIN', now: 100 })
    for (let index = 0; index < 4; index += 1) complete = collectCurrentCoin(complete)
    expect(reduce(complete, { type: 'VIDEO_ENDED', cut: 4 }).phase).toBe('flag')
  })

  it.each(['pay', 'refuse'])('records the %s choice and completes', choice => {
    const state = { ...initialPathBState, phase: 'choice', currentCut: 5, startedAt: 100 }
    const complete = reduce(state, { type: 'CHOOSE', choice, now: 500 })
    expect(complete.phase).toBe('complete')
    expect(complete.finalDecision).toBe(choice)
  })

  it('restart clears all progression and timing', () => {
    const progressed = { ...initialPathBState, phase: 'complete', currentCut: 5, collectedCoinIds: ['setu-1'], finalDecision: 'refuse', startedAt: 100, completedAt: 500 }
    expect(reduce(progressed, { type: 'RESTART' })).toEqual(initialPathBState)
  })
})
