import type { ReactNode, Ref } from 'react'

const ruled = (text: string) => `ruled px-6 sm:px-8 ${text.length > 160 || text.includes('\n') ? 'ruled-long' : ''}`

/** The card being studied. Up to two card edges below it show that more are waiting. */
export default function IndexCard({ front, back, revealed, waiting = 0, ref, children }: { front: string; back: string; revealed: boolean; waiting?: number; ref?: Ref<HTMLElement>; children?: ReactNode }) {
  return <div>
    <section ref={ref} className="relative z-10 rounded-xl border border-strong bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <p className="border-b border-sea px-6 pb-2 pt-4 text-sm text-ink-muted sm:px-8">Question</p>
      <p className={`${ruled(front)} my-4 min-h-40`}>{front}</p>
      {revealed && <div className="unfold"><div className="min-h-0 overflow-hidden">
        <p className="border-b border-t border-b-sea px-6 pb-2 pt-4 text-sm text-ink-muted sm:px-8">Answer</p>
        <p className={`${ruled(back)} my-4 min-h-20`}>{back}</p>
      </div></div>}
      <div className="border-t p-6 sm:px-8">{children}</div>
    </section>
    {waiting > 0 && <div className="relative mx-2 -mt-2 h-4 rounded-b-xl border border-strong bg-white" aria-hidden="true" />}
    {waiting > 1 && <div className="mx-4 -mt-2 h-4 rounded-b-xl border border-strong bg-white" aria-hidden="true" />}
  </div>
}
