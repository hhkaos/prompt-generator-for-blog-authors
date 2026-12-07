import { useEffect, useState } from 'react'

/**
 * Tracks whether the viewport is narrower than `maxWidth`, using a
 * ResizeObserver rather than a `resize` listener (SPEC.md §3.3).
 */
export function useNarrowViewport(maxWidth: number): boolean {
  const [narrow, setNarrow] = useState(() => window.innerWidth < maxWidth)

  useEffect(() => {
    const el = document.documentElement
    const observer = new ResizeObserver(([entry]) => {
      setNarrow(entry.contentRect.width < maxWidth)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [maxWidth])

  return narrow
}
