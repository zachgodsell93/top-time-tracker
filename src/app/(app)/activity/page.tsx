import { formatDistanceToNow } from "date-fns"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireUser } from "@/lib/auth"
import type { Tables } from "@/types/database.types"

export default async function ActivityPage() {
  const { supabase, user } = await requireUser()
  const { data } = await supabase
    .from("activity_log")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100)
  const activity = (data ?? []) as Tables<"activity_log">[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Activity</h1>
        <p className="text-sm text-muted-foreground">
          Recent create, update, archive, and delete events.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Audit log</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Summary</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activity.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {formatDistanceToNow(new Date(item.created_at), {
                      addSuffix: true,
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={item.action === "deleted" ? "destructive" : "secondary"}
                    >
                      {item.action}
                    </Badge>
                  </TableCell>
                  <TableCell>{item.entity_type}</TableCell>
                  <TableCell>{item.summary}</TableCell>
                </TableRow>
              ))}
              {!activity.length ? (
                <TableRow>
                  <TableCell className="text-muted-foreground" colSpan={4}>
                    Activity appears after you create or edit records.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
