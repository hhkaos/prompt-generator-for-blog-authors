import { useEffect } from 'react'

/**
 * React 19 sets properties and attributes on custom elements correctly, but it
 * does not map arbitrary custom events (`calciteListChange`, …) to `onX` props.
 * Wrap that once here rather than scattering `useEffect` blocks. SPEC.md §3.1.
 */
export function useCalciteEvent<T extends HTMLElement, E extends Event = CustomEvent>(
  ref: React.RefObject<T | null>,
  event: string,
  handler: (e: E) => void,
) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fn = (e: Event) => handler(e as E)
    el.addEventListener(event, fn)
    return () => el.removeEventListener(event, fn)
  }, [ref, event, handler])
}
