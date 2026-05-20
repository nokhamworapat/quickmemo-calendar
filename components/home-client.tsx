"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Memo, MemoCard } from "@/components/memo-card";
import { formatDateTime, formatTime, isToday } from "@/lib/format";
import { parseMemoText, ParsedMemo } from "@/lib/parser";

export function HomeClient() {
  const [text, setText] = useState("");
  const [memos, setMemos] = useState<Memo[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const preview = useMemo<ParsedMemo | null>(() => {
    if (!text.trim()) {
      return null;
    }

    try {
      return parseMemoText(text, { timezone: "Asia/Bangkok", defaultEventDuration: 30 });
    } catch {
      return null;
    }
  }, [text]);

  const hasDetectedDate = Boolean(preview?.suggestedCalendarEvent);

  async function loadMemos() {
    const response = await fetch("/api/memos");
    const data = await response.json();
    setMemos(data.memos || []);
  }

  useEffect(() => {
    void loadMemos();
  }, []);

  async function saveMemo(syncToCalendar = false) {
    if (!text.trim()) {
      return;
    }

    setLoading(true);
    setMessage("");

    const response = await fetch("/api/memos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, syncToCalendar })
    });
    const data = await response.json();

    if (response.ok || data.memo) {
      setText("");
      await loadMemos();
      setMessage(data.syncError || "Saved.");
    } else {
      setMessage(data.error || "Could not save memo.");
    }

    setLoading(false);
  }

  async function patchMemo(id: string, payload: Record<string, unknown>) {
    await fetch(`/api/memos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    await loadMemos();
  }

  async function deleteMemo(id: string) {
    await fetch(`/api/memos/${id}`, { method: "DELETE" });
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

  const todayItems = memos.filter((memo) => isToday(memo.startDateTime));
  const upcomingItems = memos
    .filter((memo) => memo.startDateTime && !isToday(memo.startDateTime))
    .slice(0, 5);
  const recentNotes = memos.filter((memo) => !memo.startDateTime).slice(0, 5);

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-3 pb-36 pt-4 sm:px-4 md:grid md:grid-cols-[1.15fr_0.85fr] md:gap-6 md:space-y-0 md:pb-8 md:pt-6">
      <section className="space-y-4">
        <Card className="rounded-lg border-0 shadow-sm ring-1 ring-border md:border md:ring-0">
          <CardHeader className="px-4 pb-2 pt-4">
            <CardTitle className="text-lg">Quick Capture</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-4 pb-4">
            <Textarea
              autoFocus
              placeholder="พิมพ์สิ่งที่อยากจด..."
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void saveMemo(false);
                }
              }}
              className="min-h-[190px] resize-none rounded-lg border-0 bg-background text-lg leading-8 shadow-none ring-1 ring-input placeholder:text-base focus-visible:ring-2 md:min-h-[160px]"
            />
            <div className="hidden flex-wrap items-center gap-2 md:flex">
              <Button
                size="lg"
                disabled={loading || !text.trim()}
                onClick={() => void saveMemo(false)}
              >
                <Save className="h-4 w-4" />
                Save
              </Button>
              {hasDetectedDate ? (
                <Button
                  size="lg"
                  disabled={loading}
                  variant="secondary"
                  onClick={() => void saveMemo(true)}
                >
                  <CalendarPlus className="h-4 w-4" />
                  Save + Calendar
                </Button>
              ) : null}
              {message ? <span className="text-sm text-muted-foreground">{message}</span> : null}
            </div>
          </CardContent>
        </Card>

        {preview?.suggestedCalendarEvent ? (
          <Card className="rounded-lg border-primary/30 bg-accent/60 shadow-sm">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Smart preview</CardTitle>
                <Badge>{preview.type}</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 p-4 pt-0 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">Title</p>
                <p className="font-semibold">{preview.suggestedCalendarEvent.title}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Date</p>
                <p className="font-semibold">
                  {formatDateTime(preview.suggestedCalendarEvent.startDateTime)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Start</p>
                <p className="font-semibold">
                  {formatTime(preview.suggestedCalendarEvent.startDateTime)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">End</p>
                <p className="font-semibold">
                  {formatTime(preview.suggestedCalendarEvent.endDateTime)}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <MemoSection
          title="Today"
          empty="No reminders today."
          memos={todayItems}
          onComplete={(memo) => void patchMemo(memo.id, { status: "completed" })}
          onDelete={(memo) => void deleteMemo(memo.id)}
          onSync={syncMemo}
        />
      </section>

      <aside className="space-y-4">
        <MemoSection
          title="Upcoming"
          empty="No upcoming reminders."
          memos={upcomingItems}
          onComplete={(memo) => void patchMemo(memo.id, { status: "completed" })}
          onDelete={(memo) => void deleteMemo(memo.id)}
          onSync={syncMemo}
        />
        <MemoSection
          title="Notes"
          empty="No notes yet."
          memos={recentNotes}
          onComplete={(memo) => void patchMemo(memo.id, { status: "completed" })}
          onDelete={(memo) => void deleteMemo(memo.id)}
          onSync={syncMemo}
        />
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-3 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md gap-2">
          <Button
            className="h-14 flex-1 text-base"
            disabled={loading || !text.trim()}
            onClick={() => void saveMemo(false)}
          >
            <Save className="h-5 w-5" />
            Save
          </Button>
          {hasDetectedDate ? (
            <Button
              className="h-14 flex-[1.25] text-base"
              disabled={loading}
              variant="secondary"
              onClick={() => void saveMemo(true)}
            >
              <CalendarPlus className="h-5 w-5" />
              Save + Calendar
            </Button>
          ) : null}
        </div>
        {message ? (
          <p className="mx-auto mt-2 max-w-md text-center text-sm text-muted-foreground">
            {message}
          </p>
        ) : null}
      </div>
    </main>
  );
}

function MemoSection({
  title,
  empty,
  memos,
  onComplete,
  onDelete,
  onSync
}: {
  title: string;
  empty: string;
  memos: Memo[];
  onComplete: (memo: Memo) => void;
  onDelete: (memo: Memo) => void;
  onSync: (memo: Memo) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Badge variant="secondary">{memos.length}</Badge>
      </div>
      {memos.length ? (
        <div className="space-y-3">
          {memos.map((memo) => (
            <MemoCard
              key={memo.id}
              memo={memo}
              onComplete={onComplete}
              onDelete={onDelete}
              onSync={onSync}
            />
          ))}
        </div>
      ) : (
        <Card className="p-4 text-sm text-muted-foreground">{empty}</Card>
      )}
    </section>
  );
}
