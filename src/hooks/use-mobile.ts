import * as React from "react"

const QUERY = "(max-width: 767px)"
function subscribe(notify: () => void) {
  const query = window.matchMedia(QUERY)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}
function getSnapshot() { return window.matchMedia(QUERY).matches }
export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot, () => false)
}
