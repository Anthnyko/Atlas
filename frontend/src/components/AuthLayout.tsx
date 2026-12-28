import type { ReactNode } from 'react'
import Logo from './Logo'

// The gaps SM-2 gives a card that is rated Good every time, in days.
const GAPS = [1, 6, 15, 38]

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="grid min-h-screen lg:grid-cols-2">
    <section className="hidden flex-col justify-between border-r bg-raised p-12 lg:flex">
      <Logo />
      <div className="max-w-lg">
        <p className="font-serif text-[44px] leading-[48px] tracking-[-0.01em]">Flashcards that come back before you forget them</p>
        <div className="draw mt-12 flex h-3 border border-ink" aria-hidden="true">
          {GAPS.map((days, index) => <span key={days} className={index % 2 ? 'bg-white' : 'bg-sea'} style={{ flex: days }} />)}
        </div>
        <div className="mt-2 flex text-xs tabular-nums text-ink-soft" aria-hidden="true">
          <span style={{ flex: 7 }}>Day 0</span><span style={{ flex: 15 }}>7</span><span style={{ flex: 38 }}>22</span><span>60</span>
        </div>
        <p className="mt-6 text-sm leading-6 text-ink-soft">Rate a card Good each time and the wait before its next review grows from 1 day to 6, then 15, then 38.</p>
      </div>
      <span />
    </section>
    <section className="flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-12 lg:hidden"><Logo /></div>
        <div className="arrive">{children}</div>
      </div>
    </section>
  </main>
}
