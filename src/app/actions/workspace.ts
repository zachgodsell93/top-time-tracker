"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireUser } from "@/lib/auth"
import { parseDurationToSeconds, todayDate } from "@/lib/time"
import type { TablesInsert } from "@/types/database.types"

type SupabaseServerClient = Awaited<ReturnType<typeof requireUser>>["supabase"]

const optionalText = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().trim().nullable().optional()
)

const optionalUuid = z.preprocess(
  (value) => (value === "" || value === "none" ? null : value),
  z.string().uuid().nullable().optional()
)

const optionalNumber = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) {
    return null
  }
  return Number(value)
}, z.number().finite().nonnegative().nullable().optional())

const requiredNumber = z.preprocess(
  (value) => Number(value),
  z.number().finite().nonnegative()
)

function isChecked(formData: FormData, name: string) {
  return formData
    .getAll(name)
    .some((value) => value === "on" || value === "true" || value === "1")
}

async function logActivity(
  supabase: SupabaseServerClient,
  values: TablesInsert<"activity_log">
) {
  await supabase.from("activity_log").insert(values)
}

async function resolveEntryDefaults(
  supabase: SupabaseServerClient,
  userId: string,
  projectId: string,
  taskId: string
) {
  const [{ data: profile }, { data: project }, { data: task }, { data: link }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("default_hourly_rate")
        .eq("id", userId)
        .single(),
      supabase
        .from("projects")
        .select("billing_type,is_billable_default,default_hourly_rate")
        .eq("id", projectId)
        .eq("user_id", userId)
        .single(),
      supabase
        .from("tasks")
        .select("is_billable_default,default_hourly_rate")
        .eq("id", taskId)
        .eq("user_id", userId)
        .single(),
      supabase
        .from("project_tasks")
        .select("hourly_rate,is_billable")
        .eq("project_id", projectId)
        .eq("task_id", taskId)
        .maybeSingle(),
    ])

  const nonBillableProject = project?.billing_type === "non_billable"
  const isBillable =
    !nonBillableProject &&
    (link?.is_billable ?? task?.is_billable_default ?? project?.is_billable_default ?? true)
  const hourlyRate = isBillable
    ? Number(
        link?.hourly_rate ??
          task?.default_hourly_rate ??
          project?.default_hourly_rate ??
          profile?.default_hourly_rate ??
          0
      )
    : 0

  return { hourlyRate, isBillable }
}

const clientSchema = z.object({
  contact_name: optionalText,
  currency: z.string().trim().min(3).max(3).default("AUD"),
  email: z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().email().nullable().optional()
  ),
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1),
})

export async function createClientAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = clientSchema.parse(Object.fromEntries(formData))

  const { data, error } = await supabase
    .from("clients")
    .insert({ ...values, user_id: user.id })
    .select("id,name")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "created",
    entity_id: data.id,
    entity_type: "client",
    summary: `Created client ${data.name}`,
    user_id: user.id,
  })

  revalidatePath("/clients")
}

export async function updateClientAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = clientSchema.required({ id: true }).parse(Object.fromEntries(formData))
  const { id, ...update } = values

  const { error } = await supabase
    .from("clients")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: id,
    entity_type: "client",
    summary: `Updated client ${values.name}`,
    user_id: user.id,
  })

  revalidatePath("/clients")
  revalidatePath(`/clients/${id}`)
}

export async function archiveClientAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const id = z.string().uuid().parse(formData.get("id"))
  const archived = isChecked(formData, "archived")

  const { data, error } = await supabase
    .from("clients")
    .update({ archived })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("name")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: archived ? "deleted" : "updated",
    entity_id: id,
    entity_type: "client",
    summary: `${archived ? "Archived" : "Restored"} client ${data.name}`,
    user_id: user.id,
  })

  revalidatePath("/clients")
  revalidatePath(`/clients/${id}`)
}

const taskSchema = z.object({
  default_hourly_rate: optionalNumber,
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1),
})

export async function createTaskAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = taskSchema.parse(Object.fromEntries(formData))

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      ...values,
      is_billable_default: isChecked(formData, "is_billable_default"),
      user_id: user.id,
    })
    .select("id,name")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "created",
    entity_id: data.id,
    entity_type: "task",
    summary: `Created task ${data.name}`,
    user_id: user.id,
  })

  revalidatePath("/projects")
}

export async function updateTaskAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = taskSchema.required({ id: true }).parse(Object.fromEntries(formData))
  const { id, ...update } = values

  const { error } = await supabase
    .from("tasks")
    .update({
      ...update,
      is_billable_default: isChecked(formData, "is_billable_default"),
    })
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: id,
    entity_type: "task",
    summary: `Updated task ${values.name}`,
    user_id: user.id,
  })

  revalidatePath("/projects")
}

export async function archiveTaskAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const id = z.string().uuid().parse(formData.get("id"))
  const archived = isChecked(formData, "archived")

  const { data, error } = await supabase
    .from("tasks")
    .update({ archived })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("name")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: archived ? "deleted" : "updated",
    entity_id: id,
    entity_type: "task",
    summary: `${archived ? "Archived" : "Restored"} task ${data.name}`,
    user_id: user.id,
  })

  revalidatePath("/projects")
}

const projectSchema = z.object({
  billing_type: z.enum(["hourly", "fixed_fee", "non_billable"]),
  budget_alert_pct: z.coerce.number().int().min(1).max(100).default(80),
  budget_amount: optionalNumber,
  budget_type: z.enum(["hours", "fees", "none"]).default("none"),
  client_id: optionalUuid,
  code: optionalText,
  color: z.string().trim().default("#0ea5e9"),
  default_hourly_rate: optionalNumber,
  fixed_fee_amount: optionalNumber,
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1),
  notes: optionalText,
})

function normalizeProject(values: z.infer<typeof projectSchema>) {
  return {
    ...values,
    budget_amount: values.budget_type === "none" ? null : values.budget_amount,
    budget_resets_monthly: false,
    default_hourly_rate:
      values.billing_type === "hourly" ? values.default_hourly_rate : null,
    fixed_fee_amount:
      values.billing_type === "fixed_fee" ? values.fixed_fee_amount : null,
    is_billable_default: values.billing_type !== "non_billable",
  }
}

export async function createProjectAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const parsed = projectSchema.parse(Object.fromEntries(formData))
  const values = {
    ...normalizeProject(parsed),
    budget_resets_monthly: isChecked(formData, "budget_resets_monthly"),
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({ ...values, user_id: user.id })
    .select("id,name")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  const taskIds = formData.getAll("task_ids").map(String).filter(Boolean)
  if (taskIds.length) {
    await supabase.from("project_tasks").insert(
      taskIds.map((taskId) => ({
        project_id: data.id,
        task_id: taskId,
      }))
    )
  }

  await logActivity(supabase, {
    action: "created",
    entity_id: data.id,
    entity_type: "project",
    summary: `Created project ${data.name}`,
    user_id: user.id,
  })

  revalidatePath("/projects")
}

export async function updateProjectAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const parsed = projectSchema.required({ id: true }).parse(Object.fromEntries(formData))
  const { id, ...rest } = parsed
  const values = {
    ...normalizeProject(rest as z.infer<typeof projectSchema>),
    budget_resets_monthly: isChecked(formData, "budget_resets_monthly"),
  }

  const { error } = await supabase
    .from("projects")
    .update(values)
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: id,
    entity_type: "project",
    summary: `Updated project ${parsed.name}`,
    user_id: user.id,
  })

  revalidatePath("/projects")
  revalidatePath(`/projects/${id}`)
}

export async function archiveProjectAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const id = z.string().uuid().parse(formData.get("id"))
  const archived = isChecked(formData, "archived")

  const { data, error } = await supabase
    .from("projects")
    .update({ archived })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("name")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: archived ? "deleted" : "updated",
    entity_id: id,
    entity_type: "project",
    summary: `${archived ? "Archived" : "Restored"} project ${data.name}`,
    user_id: user.id,
  })

  revalidatePath("/projects")
  revalidatePath(`/projects/${id}`)
}

export async function upsertProjectTaskAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const schema = z.object({
    billable_override: z
      .enum(["inherit", "billable", "non_billable"])
      .default("inherit"),
    hourly_rate: optionalNumber,
    project_id: z.string().uuid(),
    task_id: z.string().uuid(),
  })
  const values = schema.parse(Object.fromEntries(formData))

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", values.project_id)
    .eq("user_id", user.id)
    .single()

  if (!project) {
    throw new Error("Project not found")
  }

  const { error } = await supabase.from("project_tasks").upsert(
    {
      hourly_rate: values.hourly_rate,
      is_billable:
        values.billable_override === "inherit"
          ? null
          : values.billable_override === "billable",
      project_id: values.project_id,
      task_id: values.task_id,
    },
    { onConflict: "project_id,task_id" }
  )

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: values.project_id,
    entity_type: "project",
    summary: "Updated project task assignment",
    user_id: user.id,
  })

  revalidatePath(`/projects/${values.project_id}`)
  revalidatePath("/projects")
}

export async function removeProjectTaskAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const projectId = z.string().uuid().parse(formData.get("project_id"))
  const taskId = z.string().uuid().parse(formData.get("task_id"))

  const { error } = await supabase
    .from("project_tasks")
    .delete()
    .eq("project_id", projectId)
    .eq("task_id", taskId)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: projectId,
    entity_type: "project",
    summary: "Removed project task assignment",
    user_id: user.id,
  })

  revalidatePath(`/projects/${projectId}`)
  revalidatePath("/projects")
}

const entrySchema = z.object({
  duration: z.string().trim().min(1),
  id: z.string().uuid().optional(),
  notes: optionalText,
  project_id: z.string().uuid(),
  spent_date: z.string().trim().min(1),
  task_id: z.string().uuid(),
})

export async function startTimerAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = z
    .object({
      notes: optionalText,
      project_id: z.string().uuid(),
      task_id: z.string().uuid(),
    })
    .parse(Object.fromEntries(formData))
  const now = new Date()

  const { data: running } = await supabase
    .from("time_entries")
    .select("id,started_at,seconds")
    .eq("user_id", user.id)
    .eq("is_running", true)
    .maybeSingle()

  if (running?.started_at) {
    const elapsed =
      Number(running.seconds) +
      Math.max(0, Math.round((now.getTime() - new Date(running.started_at).getTime()) / 1000))

    await supabase
      .from("time_entries")
      .update({
        ended_at: now.toISOString(),
        is_running: false,
        seconds: elapsed,
      })
      .eq("id", running.id)
      .eq("user_id", user.id)
  }

  const defaults = await resolveEntryDefaults(
    supabase,
    user.id,
    values.project_id,
    values.task_id
  )

  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      hourly_rate_snapshot: defaults.hourlyRate,
      is_billable: defaults.isBillable,
      is_running: true,
      notes: values.notes,
      project_id: values.project_id,
      seconds: 0,
      spent_date: todayDate(),
      started_at: now.toISOString(),
      task_id: values.task_id,
      user_id: user.id,
    })
    .select("id")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "created",
    entity_id: data.id,
    entity_type: "time_entry",
    summary: "Started timer",
    user_id: user.id,
  })

  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
}

export async function stopTimerAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const id = formData.get("id") ? z.string().uuid().parse(formData.get("id")) : null
  const now = new Date()

  let query = supabase
    .from("time_entries")
    .select("id,started_at,seconds")
    .eq("user_id", user.id)
    .eq("is_running", true)

  if (id) {
    query = query.eq("id", id)
  }

  const { data: running, error: runningError } = await query.maybeSingle()

  if (runningError || !running?.started_at) {
    return
  }

  const elapsed =
    Number(running.seconds) +
    Math.max(0, Math.round((now.getTime() - new Date(running.started_at).getTime()) / 1000))

  const { error } = await supabase
    .from("time_entries")
    .update({
      ended_at: now.toISOString(),
      is_running: false,
      seconds: elapsed,
    })
    .eq("id", running.id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: running.id,
    entity_type: "time_entry",
    summary: "Stopped timer",
    user_id: user.id,
  })

  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
}

export async function createTimeEntryAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = entrySchema.parse(Object.fromEntries(formData))
  const defaults = await resolveEntryDefaults(
    supabase,
    user.id,
    values.project_id,
    values.task_id
  )
  const seconds = parseDurationToSeconds(values.duration)

  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      hourly_rate_snapshot: defaults.hourlyRate,
      is_billable: formData.has("is_billable")
        ? isChecked(formData, "is_billable")
        : defaults.isBillable,
      notes: values.notes,
      project_id: values.project_id,
      seconds,
      spent_date: values.spent_date,
      task_id: values.task_id,
      user_id: user.id,
    })
    .select("id")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "created",
    entity_id: data.id,
    entity_type: "time_entry",
    summary: "Created manual time entry",
    user_id: user.id,
  })

  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
  revalidatePath("/reports")
}

export async function setTimesheetCellDurationAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = z
    .object({
      duration: z.string().trim(),
      project_id: z.string().uuid(),
      spent_date: z.string().trim().min(1),
      task_id: z.string().uuid(),
    })
    .parse(Object.fromEntries(formData))
  const seconds = values.duration ? parseDurationToSeconds(values.duration) : 0

  const { data: entries, error: entriesError } = await supabase
    .from("time_entries")
    .select("id,is_billable,hourly_rate_snapshot,is_running,locked")
    .eq("user_id", user.id)
    .eq("project_id", values.project_id)
    .eq("task_id", values.task_id)
    .eq("spent_date", values.spent_date)
    .order("created_at")

  if (entriesError) {
    throw new Error(entriesError.message)
  }

  if (entries?.some((entry) => entry.locked || entry.is_running)) {
    throw new Error("This cell has a locked or running entry and cannot be edited inline")
  }

  const existing = entries ?? []
  const [primaryEntry, ...extraEntries] = existing

  if (!seconds) {
    if (existing.length) {
      const { error } = await supabase
        .from("time_entries")
        .delete()
        .eq("user_id", user.id)
        .in(
          "id",
          existing.map((entry) => entry.id)
        )

      if (error) {
        throw new Error(error.message)
      }
    }
  } else if (primaryEntry) {
    const { error } = await supabase
      .from("time_entries")
      .update({ seconds })
      .eq("id", primaryEntry.id)
      .eq("user_id", user.id)

    if (error) {
      throw new Error(error.message)
    }

    if (extraEntries.length) {
      const { error: deleteError } = await supabase
        .from("time_entries")
        .delete()
        .eq("user_id", user.id)
        .in(
          "id",
          extraEntries.map((entry) => entry.id)
        )

      if (deleteError) {
        throw new Error(deleteError.message)
      }
    }
  } else {
    const defaults = await resolveEntryDefaults(
      supabase,
      user.id,
      values.project_id,
      values.task_id
    )

    const { data, error } = await supabase
      .from("time_entries")
      .insert({
        hourly_rate_snapshot: defaults.hourlyRate,
        is_billable: defaults.isBillable,
        project_id: values.project_id,
        seconds,
        spent_date: values.spent_date,
        task_id: values.task_id,
        user_id: user.id,
      })
      .select("id")
      .single()

    if (error) {
      throw new Error(error.message)
    }

    await logActivity(supabase, {
      action: "created",
      entity_id: data.id,
      entity_type: "time_entry",
      summary: "Created timesheet cell entry",
      user_id: user.id,
    })
  }

  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
  revalidatePath("/reports")
}

export async function updateTimeEntryAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const values = entrySchema.required({ id: true }).parse(Object.fromEntries(formData))
  const defaults = await resolveEntryDefaults(
    supabase,
    user.id,
    values.project_id,
    values.task_id
  )
  const seconds = parseDurationToSeconds(values.duration)

  const { data: entry } = await supabase
    .from("time_entries")
    .select("hourly_rate_snapshot,is_billable,locked,project_id,task_id")
    .eq("id", values.id)
    .eq("user_id", user.id)
    .single()

  if (entry?.locked) {
    throw new Error("Locked entries cannot be edited")
  }

  const requestedBillable = formData.has("is_billable")
    ? isChecked(formData, "is_billable")
    : defaults.isBillable
  const changedBillableContext =
    entry?.project_id !== values.project_id ||
    entry?.task_id !== values.task_id ||
    entry?.is_billable !== requestedBillable
  const hourlyRateSnapshot = changedBillableContext
    ? requestedBillable
      ? defaults.hourlyRate
      : 0
    : Number(entry?.hourly_rate_snapshot ?? defaults.hourlyRate)

  const { error } = await supabase
    .from("time_entries")
    .update({
      hourly_rate_snapshot: hourlyRateSnapshot,
      is_billable: requestedBillable,
      notes: values.notes,
      project_id: values.project_id,
      seconds,
      spent_date: values.spent_date,
      task_id: values.task_id,
    })
    .eq("id", values.id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "updated",
    entity_id: values.id,
    entity_type: "time_entry",
    summary: "Updated time entry",
    user_id: user.id,
  })

  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
  revalidatePath("/reports")
}

export async function deleteTimeEntryAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const id = z.string().uuid().parse(formData.get("id"))

  const { data: entry } = await supabase
    .from("time_entries")
    .select("locked")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (entry?.locked) {
    throw new Error("Locked entries cannot be deleted")
  }

  const { error } = await supabase
    .from("time_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "deleted",
    entity_id: id,
    entity_type: "time_entry",
    summary: "Deleted time entry",
    user_id: user.id,
  })

  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
  revalidatePath("/reports")
}

export async function updateSettingsAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const schema = z.object({
    currency: z.string().trim().min(3).max(3),
    default_hourly_rate: requiredNumber,
    full_name: optionalText,
    rounding_increment_minutes: z.coerce.number().int().min(0).max(60),
    rounding_mode: z.enum(["nearest", "up", "down"]),
    week_start_day: z.coerce.number().int().min(0).max(6),
  })
  const values = schema.parse(Object.fromEntries(formData))

  const { error } = await supabase
    .from("profiles")
    .update(values)
    .eq("id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath("/settings")
  revalidatePath("/dashboard")
  revalidatePath("/timesheet")
  revalidatePath("/reports")
}

export async function createExpenseAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const schema = z.object({
    amount: requiredNumber,
    category: z.string().trim().min(1),
    notes: optionalText,
    project_id: z.string().uuid(),
    spent_date: z.string().trim().min(1),
  })
  const values = schema.parse(Object.fromEntries(formData))
  const file = formData.get("receipt")
  let receiptPath: string | null = null

  if (file instanceof File && file.size > 0) {
    receiptPath = `${user.id}/${crypto.randomUUID()}-${file.name.replaceAll("/", "-")}`
    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(receiptPath, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      })

    if (uploadError) {
      throw new Error(uploadError.message)
    }
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      ...values,
      is_billable: isChecked(formData, "is_billable"),
      receipt_path: receiptPath,
      user_id: user.id,
    })
    .select("id")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await logActivity(supabase, {
    action: "created",
    entity_id: data.id,
    entity_type: "expense",
    summary: `Logged ${values.category} expense`,
    user_id: user.id,
  })

  revalidatePath("/expenses")
  revalidatePath("/reports")
}

export async function deleteExpenseAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const id = z.string().uuid().parse(formData.get("id"))
  const path = formData.get("receipt_path")?.toString()

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    throw new Error(error.message)
  }

  if (path) {
    await supabase.storage.from("receipts").remove([path])
  }

  await logActivity(supabase, {
    action: "deleted",
    entity_id: id,
    entity_type: "expense",
    summary: "Deleted expense",
    user_id: user.id,
  })

  revalidatePath("/expenses")
  revalidatePath("/reports")
}
