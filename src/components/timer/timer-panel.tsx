"use client"

import * as React from "react"
import { Play, Square } from "lucide-react"

import { startTimerAction, stopTimerAction } from "@/app/actions/workspace"
import {
  ProjectTaskPicker,
  type ProjectOption,
  type TaskOption,
} from "@/components/forms/project-task-picker"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { formatClock } from "@/lib/time"

export type RunningTimerView = {
  id: string
  notes?: string | null
  projectLabel: string
  seconds: number
  startedAt: string
  taskLabel: string
}

export function TimerPanel({
  projects,
  running,
  tasks,
}: {
  projects: ProjectOption[]
  running?: RunningTimerView | null
  tasks: TaskOption[]
}) {
  const [formKey, setFormKey] = React.useState(0)
  const [nowMs, setNowMs] = React.useState(() => Date.now())

  React.useEffect(() => {
    if (!running) {
      return
    }

    const interval = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [running])

  const elapsed = running
    ? running.seconds +
      Math.max(
        0,
        Math.round((nowMs - new Date(running.startedAt).getTime()) / 1000)
      )
    : 0

  return (
    <Card className="overflow-hidden border-sky-200/80">
      <CardHeader className="border-b bg-sky-50/80">
        <CardTitle className="flex items-center justify-between text-base">
          New time entry
          <span className="font-mono text-2xl tabular-nums text-primary">
            {running ? formatClock(elapsed) : "0:00:00"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {running ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div className="rounded-lg border bg-background p-3">
                <p className="text-xs text-muted-foreground">Project</p>
                <p className="font-medium">{running.projectLabel}</p>
              </div>
              <div className="rounded-lg border bg-background p-3">
                <p className="text-xs text-muted-foreground">Task</p>
                <p className="font-medium">{running.taskLabel}</p>
              </div>
            </div>
            {running.notes ? (
              <p className="rounded-lg border bg-muted/40 p-3 text-sm">
                {running.notes}
              </p>
            ) : null}
            <form action={stopTimerAction}>
              <input name="id" type="hidden" value={running.id} />
              <Button type="submit" variant="destructive">
                <Square className="size-4" />
                Stop timer
              </Button>
            </form>
          </div>
        ) : (
          <form action={startTimerAction} className="space-y-4" key={formKey}>
            <ProjectTaskPicker projects={projects} tasks={tasks} />
            <Field>
              <FieldLabel>Notes</FieldLabel>
              <Textarea
                name="notes"
                placeholder="What are you working on?"
                rows={3}
              />
            </Field>
            <div className="flex items-center gap-2">
              <Button disabled={!projects.length || !tasks.length} type="submit">
                <Play className="size-4" />
                Start timer
              </Button>
              <Button
                onClick={() => setFormKey((value) => value + 1)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
