"use client"

import { Clock3, Pencil, Plus, Trash2 } from "lucide-react"

import {
  createTimeEntryAction,
  deleteTimeEntryAction,
  updateTimeEntryAction,
} from "@/app/actions/workspace"
import {
  ProjectTaskPicker,
  type ProjectOption,
  type TaskOption,
} from "@/components/forms/project-task-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { formatDuration, todayDate } from "@/lib/time"
import type { TimeEntryRow } from "@/lib/workspace"

export function ManualEntryDialog({
  defaultDate,
  entry,
  projects,
  tasks,
  triggerLabel = "Add entry",
}: {
  defaultDate?: string
  entry?: TimeEntryRow
  projects: ProjectOption[]
  tasks: TaskOption[]
  triggerLabel?: string
}) {
  const editing = Boolean(entry)
  const action = editing ? updateTimeEntryAction : createTimeEntryAction

  return (
    <Dialog>
      <DialogTrigger
        disabled={entry?.locked}
        render={
          <Button size={editing ? "icon-sm" : "default"} variant={editing ? "ghost" : "default"} />
        }
      >
        {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        <span className={editing ? "sr-only" : ""}>{triggerLabel}</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit entry" : "Manual entry"}</DialogTitle>
          <DialogDescription>
            Add time with a duration like 1:30 or 1.5. Raw seconds are stored;
            rounding is applied only when displayed or exported.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          {entry ? <input name="id" type="hidden" value={entry.id} /> : null}
          <FieldGroup>
            <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
              <Field>
                <FieldLabel>Date</FieldLabel>
                <Input
                  defaultValue={entry?.spent_date ?? defaultDate ?? todayDate()}
                  name="spent_date"
                  required
                  type="date"
                />
              </Field>
              <Field>
                <FieldLabel>Duration</FieldLabel>
                <Input
                  defaultValue={entry ? formatDuration(entry.seconds) : ""}
                  name="duration"
                  placeholder="1:30 or 1.5"
                  required
                />
              </Field>
            </div>
            <ProjectTaskPicker
              defaultProjectId={entry?.project_id}
              defaultTaskId={entry?.task_id}
              projects={projects}
              tasks={tasks}
            />
            <Field>
              <FieldLabel>Notes</FieldLabel>
              <Textarea defaultValue={entry?.notes ?? ""} name="notes" rows={3} />
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                defaultChecked={entry?.is_billable ?? true}
                name="is_billable"
              />
              <FieldLabel>Billable</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            {entry ? (
              <Button
                form={`delete-entry-${entry.id}`}
                type="submit"
                variant="destructive"
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            ) : null}
            <Button disabled={!projects.length || !tasks.length} type="submit">
              <Clock3 className="size-4" />
              {editing ? "Save entry" : "Add entry"}
            </Button>
          </DialogFooter>
        </form>
        {entry ? (
          <form
            action={deleteTimeEntryAction}
            id={`delete-entry-${entry.id}`}
            onSubmit={(event) => {
              if (!window.confirm("Delete this time entry?")) {
                event.preventDefault()
              }
            }}
          >
            <input name="id" type="hidden" value={entry.id} />
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
