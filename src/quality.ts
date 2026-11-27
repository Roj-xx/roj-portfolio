import { useSyncExternalStore } from 'react'

export type QualityTier = 'full' | 'lite' | 'static' | 'none'

export function getQualityTier(i: {
  width: number
  coarsePointer: boolean
  webgl: boolean
  reducedMotion: boolean
}): QualityTier {
  if (!i.webgl) return 'none'
  if (i.reducedMotion) return 'static'
  return i.width < 768 || i.coarsePointer ? 'lite' : 'full'
}

let webgl: boolean | undefined
function hasWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      webgl = !!gl
      // release the probe context so it doesn't count against the browser's context limit
      ;(gl as WebGLRenderingContext | null)?.getExtension?.('WEBGL_lose_context')?.loseContext()
    } catch {
      webgl ??= false
    }
  }
  return webgl
}

const mq = (q: string) => (typeof matchMedia === 'function' ? matchMedia(q) : null)

function snapshot(): QualityTier {
  return getQualityTier({
    width: innerWidth,
    coarsePointer: !!mq('(pointer: coarse)')?.matches,
    webgl: hasWebGL(),
    reducedMotion: !!mq('(prefers-reduced-motion: reduce)')?.matches,
  })
}

function subscribe(cb: () => void) {
  const lists = [mq('(pointer: coarse)'), mq('(prefers-reduced-motion: reduce)')]
  addEventListener('resize', cb)
  // Safari < 14 only has addListener/removeListener
  lists.forEach((l) => (l?.addEventListener ? l.addEventListener('change', cb) : l?.addListener(cb)))
  return () => {
    removeEventListener('resize', cb)
    lists.forEach((l) => (l?.removeEventListener ? l.removeEventListener('change', cb) : l?.removeListener(cb)))
  }
}

/** Re-evaluates on resize and media-query changes; the string snapshot only re-renders on a tier change. */
export const useQualityTier = (): QualityTier => useSyncExternalStore(subscribe, snapshot, () => 'full')
