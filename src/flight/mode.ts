import { useCallback, useState } from 'react'
import { useQualityTier, type QualityTier } from '../quality'

export type FlightMode = 'flight' | 'flat'

// The flat page is only for devices that cannot run the 3D at all (no WebGL, or the renderer crashed).
// A slow start never falls back: the loader stays up until the scene is ready.
function wantMode(tier: QualityTier): FlightMode {
  try {
    const o = new URLSearchParams(location.search).get('mode') // test/debug override, beats tier
    if (o === 'flat' || o === 'flight') return o
  } catch { /* no location */ }
  return tier === 'none' ? 'flat' : 'flight'
}

export function useFlightMode() {
  const tier = useQualityTier()
  const [failed, setFailed] = useState(false)
  const mode: FlightMode = failed ? 'flat' : wantMode(tier)
  const fail = useCallback(() => setFailed(true), [])
  return { mode, tier, fail }
}
