import { useStore } from '@/store';

export function markCrashToday() {
  try {
    useStore.setState({ lastCrashAt: new Date().toISOString() } as any);
  } catch {}
}

export function markPurchaseFailToday() {
  try {
    useStore.setState({ lastPurchaseFailAt: new Date().toISOString() } as any);
  } catch {}
}
