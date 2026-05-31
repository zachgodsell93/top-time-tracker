"use client"

import { Plus } from "lucide-react"

import { upsertProjectTaskAction } from "@/app/actions/workspace"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { TaskRow } from "@/lib/workspace"

export function ProjectTaskAssignmentForm({
  projectId,
  tasks,
}: {
  projectId: string
  tasks: TaskRow[]
}) {
  return (
    <form
      action={upsertProjectTaskAction}
      className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-[1fr_150px_180px_auto]"
    >
      <input name="project_id" type="hidden" value={projectId} />
      <Field>
        <FieldLabel>Task</FieldLabel>
        <Select name="task_id" required>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose task" />
          </SelectTrigger>
          <SelectContent align="start">
            {tasks.map((task) => (
              <SelectItem key={task.id} value={task.id}>
                {task.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel>Rate override</FieldLabel>
        <Input min="0" name="hourly_rate" step="0.01" type="number" />
      </Field>
      <Field>
        <FieldLabel>Billable override</FieldLabel>
        <Select defaultValue="inherit" name="billable_override">
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            <SelectItem value="inherit">Use defaults</SelectItem>
            <SelectItem value="billable">Billable</SelectItem>
            <SelectItem value="non_billable">Non-billable</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex items-end">
        <Button type="submit" variant="outline">
          <Plus className="size-4" />
          Assign
        </Button>
      </div>
    </form>
  )
}
