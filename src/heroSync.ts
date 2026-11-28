// The static hero in index.html is already mid-entrance when React replaces it. The new nodes
// restart the same CSS animation, so fast-forward them to where the static ones were.
const staticStart: CSSNumberish | null =
  typeof document === 'undefined' ? null : (document.querySelector('#hero [data-hero=title]')?.getAnimations()[0]?.startTime ?? null)

export function syncHeroAnimations() {
  if (typeof staticStart !== 'number') return
  const elapsed = (document.timeline.currentTime as number) - staticStart
  document.querySelectorAll('#hero [data-hero]').forEach((el) => el.getAnimations().forEach((a) => (a.currentTime = elapsed)))
}
