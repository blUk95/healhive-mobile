import { useEffect } from 'react'
import { usePathname } from 'expo-router'
import { usePostHog } from 'posthog-react-native'
import { useStore } from '@/store'

export function useScreenTracking() {
  const posthog = usePostHog()
  const pathname = usePathname()
  const analyticsEnabled = useStore((s) => s.analyticsEnabled)

  useEffect(() => {
    if (!analyticsEnabled) return
    posthog.screen(pathname)
  }, [pathname, analyticsEnabled])
}
