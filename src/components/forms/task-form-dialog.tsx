"use client"

import * as React from "react"
import { Pencil, Plus } from "lucide-react"

import { createTaskAction, updateTaskAction } from "@/app/actions/workspace"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { TaskRow } from "@/lib/workspace"

export function TaskFormDialog({ task }: { task?: TaskRow }) {
  const editing = Boolean(task)
  const [open, setOpen] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  const action = editing ? updateTaskAction : createTaskAction

  async function handleAction(formData: FormData) {
    await action(formData)
    if (!editing) {
      formRef.current?.reset()
    }
    setOpen(false)
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger
        render={
          <Button size={editing ? "icon-sm" : "default"} variant={editing ? "ghost" : "outline"} />
        }
      >
        {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        <span className={editing ? "sr-only" : ""}>
          {editing ? "Edit task" : "New task"}
        </span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit task" : "Create task"}</DialogTitle>
        </DialogHeader>
        <form
          action={handleAction}
          className="space-y-4"
          ref={formRef}
        >
          {task ? <input name="id" type="hidden" value={task.id} /> : null}
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue={task?.name ?? ""} name="name" required />
            </Field>
            <Field>
              <FieldLabel>Default hourly rate</FieldLabel>
              <Input
                defaultValue={task?.default_hourly_rate ?? ""}
                min="0"
                name="default_hourly_rate"
                step="0.01"
                type="number"
              />
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                defaultChecked={task?.is_billable_default ?? true}
                name="is_billable_default"
              />
              <FieldLabel>Billable by default</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit">{editing ? "Save task" : "Create task"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
