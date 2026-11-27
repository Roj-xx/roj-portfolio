import { content } from '../content'
import ProjectEntry from '../components/ProjectEntry'
import Heading from './Heading'

// Task 6 wires this to <InspectPanel>; until then, inspecting is a no-op.
export default function Projects({ onInspect = () => {} }: { onInspect?: (id: string) => void }) {
  return (
    <>
      <Heading numeral="II" title="Projects" />
      <div className="grid max-w-2xl gap-14">
        {content.projects.map((p, i) => (
          <ProjectEntry key={p.id} project={p} index={i} onInspect={onInspect} />
        ))}
      </div>
    </>
  )
}
