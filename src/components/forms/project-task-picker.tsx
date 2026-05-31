"use client"

import * as React from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"

export type ProjectOption = {
  color?: string | null
  id: string
  label: string
}

export type TaskOption = {
  id: string
  isBillableDefault?: boolean
  label: string
  projectId: string
}

export function ProjectTaskPicker({
  defaultBillable,
  defaultProjectId,
  defaultTaskId,
  includeBillableToggle = false,
  projects,
  tasks,
}: {
  defaultBillable?: boolean | null
  defaultProjectId?: string | null
  defaultTaskId?: string | null
  includeBillableToggle?: boolean
  projects: ProjectOption[]
  tasks: TaskOption[]
}) {
  const initialProjectId = defaultProjectId ?? projects[0]?.id ?? ""
  const [projectId, setProjectId] = React.useState(initialProjectId)
  const availableTasks = React.useMemo(
    () => tasks.filter((task) => task.projectId === projectId),
    [projectId, tasks]
  )
  const [requestedTaskId, setRequestedTaskId] = React.useState(defaultTaskId ?? "")
  const taskId = availableTasks.some((task) => task.id === requestedTaskId)
    ? requestedTaskId
    : availableTasks[0]?.id ?? ""
  const selectedTask = availableTasks.find((task) => task.id === taskId)
  const [billable, setBillable] = React.useState(
    defaultBillable ?? selectedTask?.isBillableDefault ?? true
  )

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Field>
          <FieldLabel>Project</FieldLabel>
          <Select
            name="project_id"
            onValueChange={(value) => {
              const nextProjectId = String(value)
              const nextTask = tasks.find((task) => task.projectId === nextProjectId)
              setProjectId(nextProjectId)
              setRequestedTaskId(nextTask?.id ?? "")
              setBillable(nextTask?.isBillableDefault ?? true)
            }}
            required
            value={projectId}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select project" />
            </SelectTrigger>
            <SelectContent align="start">
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: project.color ?? "#0ea5e9" }}
                  />
                  {project.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Task</FieldLabel>
          <Select
            disabled={!availableTasks.length}
            name="task_id"
            onValueChange={(value) => {
              const nextTaskId = String(value)
              const nextTask = availableTasks.find((task) => task.id === nextTaskId)
              setRequestedTaskId(nextTaskId)
              setBillable(nextTask?.isBillableDefault ?? true)
            }}
            required
            value={taskId}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select task" />
            </SelectTrigger>
            <SelectContent align="start">
              {availableTasks.map((task) => (
                <SelectItem key={task.id} value={task.id}>
                  {task.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      {includeBillableToggle ? (
        <Field orientation="horizontal">
          <input
            name="is_billable"
            type="hidden"
            value={billable ? "true" : "false"}
          />
          <Checkbox
            checked={billable}
            onCheckedChange={(checked) => setBillable(Boolean(checked))}
          />
          <FieldLabel>Billable</FieldLabel>
        </Field>
      ) : null}
    </div>
  )
}
