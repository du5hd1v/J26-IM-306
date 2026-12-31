const eventLog = []

export function logResearchEvent(event) {
  const safeEvent = {
    participantId: 'demo-participant', path: 'B', eventType: event.eventType,
    cutId: event.cutId ?? null, hotspotId: event.hotspotId ?? null,
    choice: event.choice ?? null, timestamp: new Date().toISOString(),
    elapsedMs: event.elapsedMs ?? null,
  }
  eventLog.push(safeEvent)
  if (import.meta.env.DEV) console.info('[KADHAI research event]', safeEvent)
  return safeEvent
}

export const getResearchEvents = () => eventLog.map(event => ({ ...event }))
export const clearResearchEvents = () => { eventLog.length = 0 }
