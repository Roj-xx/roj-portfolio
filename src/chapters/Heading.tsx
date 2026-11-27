export default function Heading({ numeral, title }: { numeral: string; title: string }) {
  return (
    <header className="mb-12">
      <p aria-hidden className="font-mono text-sm text-[var(--accent)]">{numeral}</p>
      <h2 className="mt-2 font-display text-4xl sm:text-5xl">{title}</h2>
    </header>
  )
}
