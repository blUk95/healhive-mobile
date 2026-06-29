import { isValidRecoveryDateKey, parseSafeRecoveryDate } from '@/utils/date';

export interface Surgery {
  id: string
  date: string
  type: string
  entryType?: 'surgery' | 'injury'
  notes?: string
}

export interface Injury {
  id: string
  bodyPart: string
  dateOfInjury?: string | null
  surgeries: Surgery[]
}

export const getDaysSinceLastSurgery = (injury: Injury): number | null => {
  if (!injury.surgeries.length) return null
  const dates = injury.surgeries
    .filter((s) => isValidRecoveryDateKey(s.date))
    .map((s) => parseSafeRecoveryDate(s.date).getTime())
  if (dates.length === 0) return null
  const latest = Math.max(...dates)
  const diff = Date.now() - latest
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

export const getLatestSurgery = (injury: Injury): Surgery | null => {
  if (!injury.surgeries.length) return null
  let latest: Surgery | null = null
  for (const surgery of injury.surgeries) {
    if (!isValidRecoveryDateKey(surgery.date)) continue
    if (!latest || surgery.date > latest.date) {
      latest = surgery
    }
  }
  return latest
}

export const getMostRecentSurgeryDate = (injuries: Injury[]): string | null => {
  return getMostRecentSurgery(injuries)?.date ?? null
}

export const getMostRecentSurgery = (injuries: Injury[]): Surgery | null => {
  let latest: Surgery | null = null
  for (const injury of injuries) {
    for (const surgery of injury.surgeries) {
      if (!isValidRecoveryDateKey(surgery.date)) continue
      if (!latest || surgery.date > latest.date) {
        latest = surgery
      }
    }
  }
  return latest
}

export const resolveEntryType = (surgery: Surgery | null | undefined): 'surgery' | 'injury' =>
  surgery?.entryType ?? 'surgery'

export type RecoveryCopyContext = 'surgery' | 'injury' | 'mixed' | 'none'

const hasValidRecoveryDate = (date: string | null | undefined): date is string =>
  isValidRecoveryDateKey(date)

/** Whether milestone copy should use surgery, injury, mixed, or neutral recovery wording. */
export const getRecoveryCopyContext = (injuries: Injury[]): RecoveryCopyContext => {
  let hasSurgeryEntry = false
  let hasInjuryEntry = false

  for (const injury of injuries) {
    for (const entry of injury.surgeries) {
      if (!hasValidRecoveryDate(entry?.date)) continue
      if (resolveEntryType(entry) === 'injury') {
        hasInjuryEntry = true
      } else {
        hasSurgeryEntry = true
      }
    }
  }

  if (!hasSurgeryEntry && !hasInjuryEntry) return 'none'
  if (hasSurgeryEntry && hasInjuryEntry) return 'mixed'
  if (hasInjuryEntry) return 'injury'
  return 'surgery'
}
