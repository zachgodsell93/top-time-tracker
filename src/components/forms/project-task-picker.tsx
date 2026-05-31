"use client"

import * as React from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Field, FieldLabel } from "@/components/ui/field"

export type ProjectOption = {
  color?: string | null
  id: string
  label: string
}

export type TaskOption = {
  id: string
  label: string
  projectId: string
}

export function ProjectTaskPicker({
  defaultProjectId,
  defaultTaskId,
  projects,
  tasks,
}: {
  defaultProjectId?: string | null
  defaultTaskId?: string | null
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

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Field>
        <FieldLabel>Project</FieldLabel>
        <Select
          name="project_id"
          onValueChange={(value) => setProjectId(String(value))}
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
          onValueChange={(value) => setRequestedTaskId(String(value))}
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
  )
}
