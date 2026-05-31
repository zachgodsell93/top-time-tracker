"use client"

import { Plus } from "lucide-react"

import { createExpenseAction } from "@/app/actions/workspace"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { todayDate } from "@/lib/time"
import type { ProjectRow } from "@/lib/workspace"

export function ExpenseFormDialog({ projects }: { projects: ProjectRow[] }) {
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        Log expense
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log expense</DialogTitle>
        </DialogHeader>
        <form
          action={createExpenseAction}
          className="space-y-4"
          encType="multipart/form-data"
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Project</FieldLabel>
              <Select name="project_id" required>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose project" />
                </SelectTrigger>
                <SelectContent align="start">
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel>Category</FieldLabel>
                <Input name="category" required />
              </Field>
              <Field>
                <FieldLabel>Amount</FieldLabel>
                <Input min="0" name="amount" required step="0.01" type="number" />
              </Field>
            </div>
            <Field>
              <FieldLabel>Date</FieldLabel>
              <Input defaultValue={todayDate()} name="spent_date" required type="date" />
            </Field>
            <Field>
              <FieldLabel>Receipt</FieldLabel>
              <Input accept="image/*,.pdf" name="receipt" type="file" />
            </Field>
            <Field>
              <FieldLabel>Notes</FieldLabel>
              <Textarea name="notes" />
            </Field>
            <Field orientation="horizontal">
              <Checkbox defaultChecked name="is_billable" />
              <FieldLabel>Billable</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button disabled={!projects.length} type="submit">
              Save expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
