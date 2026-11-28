import { useEffect } from 'react'
import type { QualityTier } from '../quality'
import './flight.css'
import HeroCopy from './HeroCopy'
import Hud from './Hud'
import Rail from './Rail'
import ContactPanel from './panels/ContactPanel'
import ExperiencePanel from './panels/ExperiencePanel'
import OriginPanel from './panels/OriginPanel'
import ProjectsPanel from './panels/ProjectsPanel'
import { initFlightScroll } from './scrollDriver'
import { useFlightUI } from './store'

export type FlightProps = { tier: QualityTier; onReady: () => void; onFail: () => void }

// The 3D scene mounts into #stage and uses these props.
export default function Flight(_props: FlightProps) {
  const { stop } = useFlightUI()
  useEffect(() => initFlightScroll(), [])
  return (
    <div className="flight">
      <div id="stage" />
      <div className="herowrap" data-off={stop !== 0} inert={stop !== 0}>
        <HeroCopy />
      </div>
      <Rail />
      <main id="panels">
        <OriginPanel />
        <ProjectsPanel />
        <ExperiencePanel />
        <ContactPanel />
      </main>
      <Hud />
      <div id="cursor" aria-hidden="true" />
      <div id="spacer" aria-hidden="true" style={{ height: '880vh' }} />
    </div>
  )
}
