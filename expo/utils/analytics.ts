import { usePostHog } from 'posthog-react-native'
import { useStore } from '@/store'
import { ANALYTICS_EVENTS, type EventProperties } from './analyticsEvents'
export function useAnalytics() {
const posthog = usePostHog()
const analyticsEnabled = useStore((s) => s.analyticsEnabled)
function capture<E extends keyof EventProperties>(
event: E,
...args: EventProperties[E] extends Record<string, never>
? []
: [properties: EventProperties[E]]
) {
if (!analyticsEnabled) return
posthog.capture(event, args[0] as Record<string, string | number | boolean>)
}
return { capture, EVENTS: ANALYTICS_EVENTS }
}
