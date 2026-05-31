"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { requireUser } from "@/lib/auth"
import {
  parseReportFilters,
  parseSharedReportOptions,
  reportFilterKeys,
  reportFiltersToRecord,
  reportFiltersToSearchParams,
} from "@/lib/reports"

function formDataToReportParams(formData: FormData) {
  const params = new URLSearchParams()

  reportFilterKeys.forEach((key) => {
    const value = formData.get(key)
    if (typeof value === "string") {
      params.set(key, value)
    }
  })

  return params
}

export async function createReportShareAction(formData: FormData) {
  const { supabase, user } = await requireUser()
  const filters = parseReportFilters(formDataToReportParams(formData))
  const name = z
    .string()
    .trim()
    .min(1)
    .default("Client report")
    .parse(formData.get("share_name") || "Client report")
  const options = parseSharedReportOptions({
    hours_mode: formData.get("hours_mode"),
    include_amounts: formData.has("include_amounts"),
    include_expenses: formData.has("include_expenses"),
  })

  const { data, error } = await supabase
    .from("report_shares")
    .insert({
      filters: reportFiltersToRecord(filters),
      name,
      options,
      user_id: user.id,
    })
    .select("token")
    .single()

  if (error) {
    throw new Error(error.message)
  }

  const params = reportFiltersToSearchParams(filters)
  params.set("share", data.token)

  redirect(`/reports?${params.toString()}`)
}
