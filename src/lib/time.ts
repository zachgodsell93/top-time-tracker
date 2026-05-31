import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  format,
  isValid,
  parseISO,
  startOfDay,
} from "date-fns"

import type { Tables } from "@/types/database.types"

export type RoundingSettings = Pick<
  Tables<"profiles">,
  "rounding_increment_minutes" | "rounding_mode"
>

export function parseDurationToSeconds(value: string) {
  const input = value.trim()

  if (!input) {
    return 0
  }

  if (/^\d+:\d{1,2}$/.test(input)) {
    const [hours, minutes] = input.split(":").map(Number)
    if (minutes >= 60) {
      throw new Error("Minutes must be less than 60")
    }
    return (hours * 60 + minutes) * 60
  }

  if (/^\d+(\.\d+)?$/.test(input)) {
    return Math.round(Number(input) * 60 * 60)
  }

  throw new Error("Use a duration like 1:30 or 1.5")
}

export function formatDuration(seconds: number) {
  const safeSeconds = Math.max(0, Math.round(seconds))
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)

  return `${hours}:${minutes.toString().padStart(2, "0")}`
}

export function formatClock(seconds: number) {
  const safeSeconds = Math.max(0, Math.round(seconds))
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const remainingSeconds = safeSeconds % 60

  return `${hours}:${minutes.toString().padStart(2, "0")}:${remainingSeconds
    .toString()
    .padStart(2, "0")}`
}

export function roundSeconds(seconds: number, settings: RoundingSettings) {
  const increment = settings.rounding_increment_minutes

  if (!increment || increment <= 0) {
    return Math.max(0, Math.round(seconds))
  }

  const incrementSeconds = increment * 60
  const quotient = seconds / incrementSeconds

  if (settings.rounding_mode === "up") {
    return Math.ceil(quotient) * incrementSeconds
  }

  if (settings.rounding_mode === "down") {
    return Math.floor(quotient) * incrementSeconds
  }

  return Math.round(quotient) * incrementSeconds
}

export function secondsToHours(seconds: number) {
  return seconds / 3600
}

export function formatHours(seconds: number, settings: RoundingSettings) {
  return secondsToHours(roundSeconds(seconds, settings)).toFixed(2)
}

export function rateToAmountCents(seconds: number, hourlyRate: number) {
  return Math.round(secondsToHours(seconds) * hourlyRate * 100)
}

export function formatCurrency(amountCents: number, currency = "AUD") {
  return new Intl.NumberFormat("en-AU", {
    currency,
    style: "currency",
  }).format(amountCents / 100)
}

export function todayDate() {
  return format(new Date(), "yyyy-MM-dd")
}

export function toDateInput(value: string | Date) {
  const date = typeof value === "string" ? parseISO(value) : value

  if (!isValid(date)) {
    return todayDate()
  }

  return format(date, "yyyy-MM-dd")
}

export function startOfConfiguredWeek(date: Date, weekStartDay: number) {
  const normalized = startOfDay(date)
  const day = normalized.getDay()
  const diff = (day - weekStartDay + 7) % 7

  return addDays(normalized, -diff)
}

export function getWeekDays(anchor: Date, weekStartDay: number) {
  const start = startOfConfiguredWeek(anchor, weekStartDay)

  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function parseDateParam(value: string | null | undefined) {
  if (!value) {
    return new Date()
  }

  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : new Date()
}

export function dayRangeIso(date: Date) {
  return {
    end: endOfDay(date).toISOString(),
    start: startOfDay(date).toISOString(),
  }
}

export function calendarDayDiff(a: Date, b: Date) {
  return differenceInCalendarDays(startOfDay(a), startOfDay(b))
}
