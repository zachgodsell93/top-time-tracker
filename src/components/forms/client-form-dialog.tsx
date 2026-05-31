"use client"

import * as React from "react"
import { Pencil, Plus } from "lucide-react"

import { createClientAction, updateClientAction } from "@/app/actions/workspace"
import { Button } from "@/components/ui/button"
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
import type { ClientRow } from "@/lib/workspace"

export function ClientFormDialog({ client }: { client?: ClientRow }) {
  const editing = Boolean(client)
  const [open, setOpen] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  const action = editing ? updateClientAction : createClientAction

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
          <Button size={editing ? "icon-sm" : "default"} variant={editing ? "ghost" : "default"} />
        }
      >
        {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        <span className={editing ? "sr-only" : ""}>
          {editing ? "Edit client" : "New client"}
        </span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit client" : "Create client"}</DialogTitle>
        </DialogHeader>
        <form
          action={handleAction}
          className="space-y-4"
          ref={formRef}
        >
          {client ? <input name="id" type="hidden" value={client.id} /> : null}
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue={client?.name ?? ""} name="name" required />
            </Field>
            <Field>
              <FieldLabel>Contact</FieldLabel>
              <Input
                defaultValue={client?.contact_name ?? ""}
                name="contact_name"
              />
            </Field>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input
                defaultValue={client?.email ?? ""}
                name="email"
                type="email"
              />
            </Field>
            <Field>
              <FieldLabel>Currency</FieldLabel>
              <Input
                defaultValue={client?.currency ?? "AUD"}
                maxLength={3}
                name="currency"
                required
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit">{editing ? "Save client" : "Create client"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
