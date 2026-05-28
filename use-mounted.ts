import { useSyncExternalStore } from 'react'

/**
 * Hook to track whether the component has mounted on the client.
 * Uses useSyncExternalStore for SSR-safe hydration.
 * Returns false during SSR and true on the client after hydration.
 *
 * Note: When server and client snapshots differ, React handles this
 * gracefully with useSyncExternalStore - it synchronously re-renders
 * on the client with the correct value. This is the React-recommended
 * pattern for client-only state detection.
 */
const emptySubscribe = () => () => {}

export function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,   // Client snapshot: always true
    () => false,  // Server snapshot: always false
  )
}
