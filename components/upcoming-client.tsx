"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Memo, MemoCard } from "@/components/memo-card";

export function UpcomingClient() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [message, setMessage] = useState("");

  async function loadMemos() {
    const response = await fetch("/api/memos");
    const data = await response.json();
    setMemos(data.memos || []);
  }

  useEffect(() => {
    void loadMemos();
  }, []);

  const upcoming = useMemo(
    () =>
      memos
        .filter((memo) => memo.startDateTime && memo.status === "active")
        .sort(
          (a, b) =>
            new Date(a.startDateTime || 0).getTime() -
            new Date(b.startDateTime || 0).getTime()
        ),
    [memos]
  );

  async function patchMemo(id: string, payload: Record<string, unknown>) {
    await fetch(`/api/memos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    await loadMemos();
  }

  async function syncMemo(memo: Memo) {
    const response = await fetch("/api/calendar/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memoId: memo.id })
    });
    const data = await response.json();
    setMessage(data.error || data.message || "Calendar synced.");
    await loadMemos();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-3 pb-28 pt-4 sm:px-4 md:pb-8 md:pt-6">
      <div>
        <h1 className="text-2xl font-semibold">Upcoming</h1>
        <p className="text-sm text-muted-foreground">
          Reminders and calendar-capable memos sorted by date.
        </p>
      </div>
      {message ? <Card className="p-3 text-sm text-muted-foreground">{message}</Card> : null}
      <div className="space-y-3">
        {upcoming.length ? (
          upcoming.map((memo) => (
            <MemoCard
              key={memo.id}
              memo={memo}
              onComplete={(item) => void patchMemo(item.id, { status: "completed" })}
              onDelete={async (item) => {
                await fetch(`/api/memos/${item.id}`, { method: "DELETE" });
                await loadMemos();
              }}
              onSync={syncMemo}
            />
          ))
        ) : (
          <Card className="p-4 text-sm text-muted-foreground">No upcoming reminders.</Card>
        )}
      </div>
    </main>
  );
}
