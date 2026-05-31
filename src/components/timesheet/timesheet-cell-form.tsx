"use client"

import * as React from "react"

import { setTimesheetCellDurationAction } from "@/app/actions/workspace"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDuration, parseDurationToSeconds } from "@/lib/time"

export function TimesheetCellForm({
  day,
  projectId,
  taskId,
  totalSeconds,
}: {
  day: string
  projectId: string
  taskId: string
  totalSeconds: number
}) {
  const [editing, setEditing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isPending, startTransition] = React.useTransition()
  const [value, setValue] = React.useState(
    totalSeconds ? formatDuration(totalSeconds) : ""
  )
  const formRef = React.useRef<HTMLFormElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  function submit() {
    formRef.current?.requestSubmit()
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const rawDuration = value.trim()
    let formattedDuration = ""

    try {
      if (rawDuration) {
        formattedDuration = formatDuration(parseDurationToSeconds(rawDuration))
      }
    } catch (durationError) {
      setError(
        durationError instanceof Error
          ? durationError.message
          : "Use a duration like 1:30 or 1.5"
      )
      return
    }

    startTransition(async () => {
      try {
        await setTimesheetCellDurationAction(formData)
        setValue(formattedDuration)
        setError(null)
        setEditing(false)
      } catch (actionError) {
        setError(
          actionError instanceof Error
            ? actionError.message
            : "Could not save this cell"
        )
      }
    })
  }

  if (!editing) {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button
          aria-label={`Edit ${day} duration`}
          className="min-w-20 justify-end font-mono tabular-nums"
          onClick={() => {
            setValue(totalSeconds ? formatDuration(totalSeconds) : "")
            setEditing(true)
          }}
          size="sm"
          type="button"
          variant="ghost"
        >
          {totalSeconds ? formatDuration(totalSeconds) : "-"}
        </Button>
        {error ? <p className="max-w-32 text-xs text-destructive">{error}</p> : null}
      </div>
    )
  }

  return (
    <form className="flex flex-col items-end gap-1" onSubmit={handleSubmit} ref={formRef}>
      <input name="project_id" type="hidden" value={projectId} />
      <input name="task_id" type="hidden" value={taskId} />
      <input name="spent_date" type="hidden" value={day} />
      <Input
        aria-label={`Duration for ${day}`}
        className="h-8 w-24 text-right font-mono tabular-nums"
        disabled={isPending}
        name="duration"
        onBlur={submit}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            submit()
          }

          if (event.key === "Escape") {
            event.preventDefault()
            setValue(totalSeconds ? formatDuration(totalSeconds) : "")
            setError(null)
            setEditing(false)
          }
        }}
        placeholder="1:30"
        ref={inputRef}
        value={value}
      />
      {error ? <p className="max-w-32 text-xs text-destructive">{error}</p> : null}
    </form>
  )
}
