import { content } from '../content'
import { fx, getUI, relicArrived, setUI, toast } from './store'

type At = { x: number; y: number; z: number }
/** The scene wires this to the spark pool; kept out of here so the module needs no WebGL. */
export const relicFx = {
  spark: (_at: At, _gold: boolean, _power: number, _white?: boolean) => {},
  corePos: (): At => ({ x: 0, y: 0, z: 0 }),
}

const name = (k: number) => content.relics[k]

export function collectRelic(k: number, at: At) {
  const u = getUI()
  if (u.found[k]) return
  setUI({ found: u.found.map((f, j) => f || j === k) })
  relicFx.spark(at, true, 1.2)
  toast(`Shard of ${name(k)} found`)
}

export function arriveRelic(k: number) {
  relicArrived[k] = true
  fx.gold = 1; fx.pulse = 1
  relicFx.spark(relicFx.corePos(), true, 1.6)
  const n = relicArrived.filter(Boolean).length
  if (n < 4) return toast(`The Core absorbs ${name(k)} · ${n}/4`)
  setTimeout(() => {
    setUI({ whole: true })
    fx.flash = 1; fx.gold = 1
    const c = relicFx.corePos()
    relicFx.spark(c, true, 2.2); relicFx.spark(c, true, 1.4, true)
    toast('All four shards found. The Core is whole.')
  }, 900)
}
