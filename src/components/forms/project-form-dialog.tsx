"use client"

import * as React from "react"
import { Pencil, Plus } from "lucide-react"

import { createProjectAction, updateProjectAction } from "@/app/actions/workspace"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { ClientRow, ProjectRow, TaskRow } from "@/lib/workspace"

type BillingType = "hourly" | "fixed_fee" | "non_billable"
type BudgetType = "hours" | "fees" | "none"

export function ProjectFormDialog({
  clients,
  project,
  projectTaskIds = [],
  tasks,
}: {
  clients: ClientRow[]
  project?: ProjectRow
  projectTaskIds?: string[]
  tasks: TaskRow[]
}) {
  const editing = Boolean(project)
  const [billingType, setBillingType] = React.useState<BillingType>(
    project?.billing_type ?? "hourly"
  )
  const [budgetType, setBudgetType] = React.useState<BudgetType>(
    project?.budget_type ?? "none"
  )
  const [open, setOpen] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  const action = editing ? updateProjectAction : createProjectAction

  async function handleAction(formData: FormData) {
    await action(formData)
    if (!editing) {
      formRef.current?.reset()
      setBillingType("hourly")
      setBudgetType("none")
    }
    setOpen(false)
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger
        render={
          <Button size={editing ? "icon-sm" : "default"} variant={editing ? "ghost" : "default"} />
        }
      >
        {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        <span className={editing ? "sr-only" : ""}>
          {editing ? "Edit project" : "New project"}
        </span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit project" : "Create project"}</DialogTitle>
          <DialogDescription>
            Billing type controls which rate fields are available and whether
            new entries default to billable.
          </DialogDescription>
        </DialogHeader>
        <form
          action={handleAction}
          className="space-y-5"
          ref={formRef}
        >
          {project ? <input name="id" type="hidden" value={project.id} /> : null}
          <FieldGroup>
            <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
              <Field>
                <FieldLabel>Name</FieldLabel>
                <Input defaultValue={project?.name ?? ""} name="name" required />
              </Field>
              <Field>
                <FieldLabel>Code</FieldLabel>
                <Input defaultValue={project?.code ?? ""} name="code" />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel>Client</FieldLabel>
                <Select
                  defaultValue={project?.client_id ?? "none"}
                  name="client_id"
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="none">No client</SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Billing type</FieldLabel>
                <Select
                  name="billing_type"
                  onValueChange={(value) => setBillingType(value as BillingType)}
                  value={billingType}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="hourly">Hourly budget</SelectItem>
                    <SelectItem value="fixed_fee">Fixed fee</SelectItem>
                    <SelectItem value="non_billable">Non-billable</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Colour</FieldLabel>
                <Input
                  defaultValue={project?.color ?? "#0ea5e9"}
                  name="color"
                  type="color"
                />
              </Field>
            </div>
            {billingType === "hourly" ? (
              <Field>
                <FieldLabel>Default hourly rate</FieldLabel>
                <Input
                  defaultValue={project?.default_hourly_rate ?? ""}
                  min="0"
                  name="default_hourly_rate"
                  step="0.01"
                  type="number"
                />
              </Field>
            ) : null}
            {billingType === "fixed_fee" ? (
              <Field>
                <FieldLabel>Fixed fee amount</FieldLabel>
                <Input
                  defaultValue={project?.fixed_fee_amount ?? ""}
                  min="0"
                  name="fixed_fee_amount"
                  step="0.01"
                  type="number"
                />
              </Field>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel>Budget type</FieldLabel>
                <Select
                  name="budget_type"
                  onValueChange={(value) => setBudgetType(value as BudgetType)}
                  value={budgetType}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="hours">Hours</SelectItem>
                    <SelectItem value="fees">Fees</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {budgetType !== "none" ? (
                <Field>
                  <FieldLabel>Budget amount</FieldLabel>
                  <Input
                    defaultValue={project?.budget_amount ?? ""}
                    min="0"
                    name="budget_amount"
                    step="0.01"
                    type="number"
                  />
                </Field>
              ) : null}
              <Field>
                <FieldLabel>Alert threshold %</FieldLabel>
                <Input
                  defaultValue={project?.budget_alert_pct ?? 80}
                  max="100"
                  min="1"
                  name="budget_alert_pct"
                  type="number"
                />
              </Field>
            </div>
            <Field orientation="horizontal">
              <Checkbox
                defaultChecked={project?.budget_resets_monthly ?? false}
                name="budget_resets_monthly"
              />
              <FieldLabel>Budget resets monthly</FieldLabel>
            </Field>
            <Field>
              <FieldLabel>Notes</FieldLabel>
              <Textarea defaultValue={project?.notes ?? ""} name="notes" />
            </Field>
            {!editing ? (
              <Field>
                <FieldLabel>Available tasks</FieldLabel>
                <div className="grid gap-2 sm:grid-cols-2">
                  {tasks.map((task) => (
                    <label
                      className="flex items-center gap-2 rounded-lg border p-2 text-sm"
                      key={task.id}
                    >
                      <Checkbox
                        defaultChecked={projectTaskIds.includes(task.id)}
                        name="task_ids"
                        value={task.id}
                      />
                      {task.name}
                    </label>
                  ))}
                </div>
              </Field>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit">
              {editing ? "Save project" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
