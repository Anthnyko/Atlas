/** Drops a copy of the card off the bottom of the screen, uncovering whatever replaces it. */
export function dropCard(card: HTMLElement | null) {
  // Old browsers can't animate it, and some people ask for less motion: they just get the next card.
  if (!card?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const { top, left, width, height } = card.getBoundingClientRect()
  const copy = card.cloneNode(true) as HTMLElement
  copy.inert = true
  Object.assign(copy.style, { position: 'fixed', zIndex: '50', top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` })
  document.body.append(copy)

  // Far enough that the tilted corner clears the screen too.
  const distance = window.innerHeight - top + width / 6
  const tilt = Math.random() < 0.5 ? -1 : 1
  const fall = copy.animate(
    [
      { transform: 'none', easing: 'cubic-bezier(0.33, 0, 0.67, 1)' },
      { transform: `translateY(-6px) rotate(${tilt}deg)`, offset: 0.2, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
      { transform: `translateY(${distance}px) rotate(${tilt * 9}deg)` },
    ],
    { duration: 600, fill: 'forwards' },
  )
  fall.onfinish = fall.oncancel = () => copy.remove()
}
