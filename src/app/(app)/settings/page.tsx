import { updateSettingsAction } from "@/app/actions/workspace"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { requireUser } from "@/lib/auth"

export default async function SettingsPage() {
  const { profile } = await requireUser()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure default rates, rounding, currency, and week start.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base">Profile & rounding</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateSettingsAction} className="space-y-5">
            <FieldGroup>
              <Field>
                <FieldLabel>Name</FieldLabel>
                <Input defaultValue={profile.full_name ?? ""} name="full_name" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Default hourly rate</FieldLabel>
                  <Input
                    defaultValue={profile.default_hourly_rate}
                    min="0"
                    name="default_hourly_rate"
                    step="0.01"
                    type="number"
                  />
                </Field>
                <Field>
                  <FieldLabel>Currency</FieldLabel>
                  <Input
                    defaultValue={profile.currency}
                    maxLength={3}
                    name="currency"
                    required
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field>
                  <FieldLabel>Rounding increment</FieldLabel>
                  <Select
                    defaultValue={String(profile.rounding_increment_minutes)}
                    name="rounding_increment_minutes"
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="start">
                      <SelectItem value="0">Off</SelectItem>
                      <SelectItem value="6">6 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel>Rounding mode</FieldLabel>
                  <Select
                    defaultValue={profile.rounding_mode}
                    name="rounding_mode"
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="start">
                      <SelectItem value="nearest">Nearest</SelectItem>
                      <SelectItem value="up">Up</SelectItem>
                      <SelectItem value="down">Down</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel>Week starts</FieldLabel>
                  <Select
                    defaultValue={String(profile.week_start_day)}
                    name="week_start_day"
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="start">
                      <SelectItem value="1">Monday</SelectItem>
                      <SelectItem value="0">Sunday</SelectItem>
                      <SelectItem value="6">Saturday</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </FieldGroup>
            <Button type="submit">Save settings</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
