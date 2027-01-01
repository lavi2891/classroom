/**
 * Formats seconds into MM:SS (or +MM:SS when negative / overtime).
 * Always meant to be displayed with dir="ltr" and tabular-nums.
 */
export function formatCountdown(totalSeconds: number): {
  text: string
  isOvertime: boolean
} {
  const isOvertime = totalSeconds < 0
  const absSeconds = Math.abs(Math.trunc(totalSeconds))
  const mins = Math.floor(absSeconds / 60)
  const secs = absSeconds % 60
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  return {
    text: isOvertime ? `+${mm}:${ss}` : `${mm}:${ss}`,
    isOvertime,
  }
}

/**
 * Formats a Date object as HH:MM (24-hour clock).
 */
export function formatClockHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

/**
 * Computes a sensible default bell time string (HH:MM) based on current time + lesson minutes.
 */
export function getDefaultBellTime(totalMinutes: number, now: Date = new Date()): string {
  const target = new Date(now.getTime() + Math.max(totalMinutes, 5) * 60_000)
  return formatClockHHMM(target)
}

/**
 * Parses an "HH:MM" bell time string into a Date relative to `now`.
 * Handles midnight rollover cleanly if the bell is just past midnight.
 */
export function parseBellTime(bellTimeHHMM: string, now: Date): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(bellTimeHHMM.trim())
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null

  const bellDate = new Date(now)
  bellDate.setHours(hours, minutes, 0, 0)

  // If bell time appears > 12 hours in the past, assume next day
  const diffHours = (bellDate.getTime() - now.getTime()) / 3_600_000
  if (diffHours < -12) {
    bellDate.setDate(bellDate.getDate() + 1)
  }
  return bellDate
}

export interface ScheduleStatus {
  projectedEndDate: Date
  projectedEndLabel: string
  /** Positive = over bell time (late), Negative = ahead of bell time */
  deltaMinutes: number
  state: 'on-time' | 'ahead' | 'overtime' | 'unset'
  label: string
}

/**
 * Calculates projected lesson completion time and compares it to the target bell time.
 */
export function computeScheduleStatus(
  now: Date,
  remainingBlockSeconds: number,
  futureBlocksMinutes: number,
  bellTimeHHMM: string,
): ScheduleStatus {
  const effectiveCurrentSeconds = Math.max(0, remainingBlockSeconds)
  const totalRemainingMs = (effectiveCurrentSeconds + futureBlocksMinutes * 60) * 1000
  const projectedEndDate = new Date(now.getTime() + totalRemainingMs)
  const projectedEndLabel = formatClockHHMM(projectedEndDate)

  const bellDate = parseBellTime(bellTimeHHMM, now)
  if (!bellDate) {
    return {
      projectedEndDate,
      projectedEndLabel,
      deltaMinutes: 0,
      state: 'unset',
      label: 'לא הוגדר צלצול',
    }
  }

  const diffSeconds = (projectedEndDate.getTime() - bellDate.getTime()) / 1000
  const deltaMinutes = Math.round(diffSeconds / 60)

  if (deltaMinutes > 0) {
    return {
      projectedEndDate,
      projectedEndLabel,
      deltaMinutes,
      state: 'overtime',
      label: `חריגה של ${deltaMinutes} דק׳`,
    }
  }

  if (deltaMinutes < 0) {
    return {
      projectedEndDate,
      projectedEndLabel,
      deltaMinutes,
      state: 'ahead',
      label: `הקדמה של ${Math.abs(deltaMinutes)} דק׳`,
    }
  }

  return {
    projectedEndDate,
    projectedEndLabel,
    deltaMinutes: 0,
    state: 'on-time',
    label: 'בדיוק בזמן',
  }
}
