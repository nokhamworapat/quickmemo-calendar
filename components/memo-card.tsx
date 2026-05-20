"use client";

import { CalendarPlus, Check, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";

export type Memo = {
  id: string;
  originalText: string;
  title: string;
  type: "note" | "task" | "reminder" | "calendar";
  content: string | null;
  dueDate: string | null;
  startDateTime: string | null;
  endDateTime: string | null;
  status: "active" | "completed" | "archived";
  calendarSyncStatus: "none" | "pending" | "synced" | "failed";
  googleCalendarEventId: string | null;
  createdAt: string;
};

function typeLabel(type: Memo["type"]) {
  return {
    note: "Note",
    task: "Task",
    reminder: "Reminder",
    calendar: "Calendar"
  }[type];
}

function syncBadge(status: Memo["calendarSyncStatus"]) {
  if (status === "synced") {
    return <Badge variant="success">Synced</Badge>;
  }

  if (status === "failed") {
    return <Badge variant="destructive">Sync failed</Badge>;
  }

  if (status === "pending") {
    return <Badge variant="warning">Pending</Badge>;
  }

  return null;
}

export function MemoCard({
  memo,
  onComplete,
  onDelete,
  onSync
}: {
  memo: Memo;
  onComplete?: (memo: Memo) => void;
  onDelete?: (memo: Memo) => void;
  onSync?: (memo: Memo) => void;
}) {
  return (
    <Card className="rounded-lg p-3 shadow-sm sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={memo.type === "note" ? "secondary" : "default"}>
              {typeLabel(memo.type)}
            </Badge>
            {memo.status === "completed" ? <Badge variant="success">Completed</Badge> : null}
            {syncBadge(memo.calendarSyncStatus)}
          </div>
          <div>
            <h3 className="break-words text-base font-semibold leading-6">{memo.title}</h3>
            <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
              {memo.originalText}
            </p>
          </div>
          {memo.startDateTime ? (
            <p className="text-sm font-medium text-primary">
              {formatDateTime(memo.startDateTime)}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {memo.startDateTime && !memo.googleCalendarEventId ? (
            <Button
              aria-label="Sync to Google Calendar"
              size="icon"
              variant="ghost"
              className="h-9 w-9"
              onClick={() => onSync?.(memo)}
            >
              <CalendarPlus className="h-4 w-4" />
            </Button>
          ) : null}
          {memo.status !== "completed" ? (
            <Button
              aria-label="Mark completed"
              size="icon"
              variant="ghost"
              className="h-9 w-9"
              onClick={() => onComplete?.(memo)}
            >
              <Check className="h-4 w-4" />
            </Button>
          ) : null}
          <Button
            aria-label="Delete memo"
            size="icon"
            variant="ghost"
            className="h-9 w-9"
            onClick={() => onDelete?.(memo)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
