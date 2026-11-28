import { useCallback, useEffect, useRef, useState } from 'react'
import { useQualityTier, type QualityTier } from '../quality'

export type FlightMode = 'flight' | 'flat'
const READY_MS = 8000

function wantMode(tier: QualityTier): FlightMode {
  try {
    const o = new URLSearchParams(location.search).get('mode') // test/debug override, beats tier
    if (o === 'flat' || o === 'flight') return o
  } catch { /* no location */ }
  if (tier === 'full' || tier === 'lite') return 'flight'
  try {
    if (tier === 'static' && sessionStorage.getItem('flight') === '1') return 'flight'
  } catch { /* storage blocked */ }
  return 'flat'
}

export function useFlightMode() {
  const tier = useQualityTier()
  const [failed, setFailed] = useState(false)
  const isReady = useRef(false)
  const [started, setStarted] = useState(false)
  const want = wantMode(tier)
  const mode: FlightMode = failed ? 'flat' : want

  useEffect(() => {
    if (mode !== 'flight' || !started) return
    const t = setTimeout(() => {
      if (!isReady.current) setFailed(true)
    }, READY_MS)
    return () => clearTimeout(t)
  }, [mode, started])

  // Armed when the scene mount begins, so the 8 s budget covers chunk download and GPU init, not the wait for load.
  const start = useCallback(() => setStarted(true), [])
  const fail = useCallback(() => setFailed(true), [])
  const ready = useCallback(() => {
    isReady.current = true
  }, [])
  return { mode, tier, fail, ready, start }
}
