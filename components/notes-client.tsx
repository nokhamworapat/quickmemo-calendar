"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Memo, MemoCard } from "@/components/memo-card";

export function NotesClient() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [editing, setEditing] = useState<Memo | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const loadMemos = useCallback(async () => {
    const params = new URLSearchParams();
    if (type !== "all") {
      params.set("type", type);
    }
    if (search.trim()) {
      params.set("q", search.trim());
    }

    const response = await fetch(`/api/memos?${params.toString()}`);
    const data = await response.json();
    setMemos(data.memos || []);
  }, [search, type]);

  useEffect(() => {
    void loadMemos();
  }, [loadMemos]);

  const filtered = useMemo(() => memos, [memos]);

  async function patchMemo(id: string, payload: Record<string, unknown>) {
    await fetch(`/api/memos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    setEditing(null);
    await loadMemos();
  }

  async function deleteMemo(id: string) {
    await fetch(`/api/memos/${id}`, { method: "DELETE" });
    await loadMemos();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-3 pb-28 pt-4 sm:px-4 md:pb-8 md:pt-6">
      <div>
        <h1 className="text-2xl font-semibold">All notes</h1>
        <p className="text-sm text-muted-foreground">Search, edit, complete, or delete memos.</p>
      </div>

      <Card className="grid gap-3 rounded-lg p-3 sm:grid-cols-[1fr_180px_auto] sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search notes"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                void loadMemos();
              }
            }}
          />
        </div>
        <Select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">All types</option>
          <option value="note">Note</option>
          <option value="task">Task</option>
          <option value="reminder">Reminder</option>
          <option value="calendar">Calendar</option>
        </Select>
        <Button variant="secondary" onClick={() => void loadMemos()}>
          Search
        </Button>
      </Card>

      {editing ? (
        <Card className="space-y-3 p-4">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          <Input value={content} onChange={(event) => setContent(event.target.value)} />
          <div className="flex gap-2">
            <Button
              onClick={() => void patchMemo(editing.id, { title, content })}
              disabled={!title.trim()}
            >
              Save edit
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="space-y-3">
        {filtered.length ? (
          filtered.map((memo) => (
          <div key={memo.id} className="space-y-1">
              <MemoCard
                memo={memo}
                onComplete={(item) => void patchMemo(item.id, { status: "completed" })}
                onDelete={(item) => void deleteMemo(item.id)}
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-9 px-2"
                onClick={() => {
                  setEditing(memo);
                  setTitle(memo.title);
                  setContent(memo.content || memo.originalText);
                }}
              >
                Edit
              </Button>
            </div>
          ))
        ) : (
          <Card className="p-4 text-sm text-muted-foreground">No memos found.</Card>
        )}
      </div>
    </main>
  );
}
