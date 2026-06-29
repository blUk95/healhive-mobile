import AsyncStorage from '@react-native-async-storage/async-storage';

/** Persisted shuffle / activity diagnostics (NDJSON, capped). */
export const FREEZE_DIAGNOSTIC_LOG_KEY = '__freeze_diagnostic_log__';

const MAX_LINES = 400;

/**
 * Append one line to the freeze diagnostic log. Fire-and-forget; never throws.
 * Prefixes event with SHUFFLE_ when missing.
 */
export function logShuffleDiagnostic(
  event: string,
  payload?: Record<string, unknown>
): void {
  const msg = event.startsWith('SHUFFLE_') ? event : `SHUFFLE_${event}`;
  const line = JSON.stringify({
    t: new Date().toISOString(),
    msg,
    ...(payload ?? {}),
  });

  void (async () => {
    try {
      const prev = await AsyncStorage.getItem(FREEZE_DIAGNOSTIC_LOG_KEY);
      const rows = prev ? prev.split('\n').filter(Boolean) : [];
      rows.push(line);
      await AsyncStorage.setItem(
        FREEZE_DIAGNOSTIC_LOG_KEY,
        rows.slice(-MAX_LINES).join('\n')
      );
    } catch {
      // never break app flow for diagnostics
    }
  })();
}
