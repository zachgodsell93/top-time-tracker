import { describe, expect, it } from "vitest"

import {
  formatDuration,
  parseDurationToSeconds,
  roundSeconds,
} from "./time"

describe("time helpers", () => {
  it("parses colon and decimal durations", () => {
    expect(parseDurationToSeconds("1:30")).toBe(5400)
    expect(parseDurationToSeconds("1.5")).toBe(5400)
  })

  it("formats durations as h:mm", () => {
    expect(formatDuration(5400)).toBe("1:30")
    expect(formatDuration(60)).toBe("0:01")
  })

  it("rounds without mutating raw seconds", () => {
    const settings = {
      rounding_increment_minutes: 15,
      rounding_mode: "nearest" as const,
    }

    expect(roundSeconds(7 * 60, settings)).toBe(0)
    expect(roundSeconds(8 * 60, settings)).toBe(15 * 60)
  })

  it("supports up and down rounding modes", () => {
    expect(
      roundSeconds(61, {
        rounding_increment_minutes: 6,
        rounding_mode: "up",
      })
    ).toBe(6 * 60)
    expect(
      roundSeconds(359, {
        rounding_increment_minutes: 6,
        rounding_mode: "down",
      })
    ).toBe(0)
  })
})
