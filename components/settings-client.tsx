"use client";

import { useEffect, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import { CalendarCheck, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type SettingsResponse = {
  settings: {
    autoSyncToCalendar: boolean;
    defaultEventDuration: number;
    timezone: string;
  };
  googleConnected: boolean;
  googleAuthConfigured: boolean;
  sessionUser: { name?: string | null; email?: string | null; image?: string | null } | null;
};

export function SettingsClient() {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [message, setMessage] = useState("");

  async function loadSettings() {
    const response = await fetch("/api/settings");
    setData(await response.json());
  }

  useEffect(() => {
    void loadSettings();
  }, []);

  async function updateSettings(payload: Record<string, unknown>) {
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const next = await response.json();

    if (response.ok) {
      setData((current) => (current ? { ...current, settings: next.settings } : current));
      setMessage("Settings saved.");
    } else {
      setMessage(next.error || "Could not save settings.");
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-3 pb-28 pt-4 sm:px-4 md:pb-8 md:pt-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Google Calendar is optional. Local memos keep working without it.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Google Calendar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={data?.googleConnected ? "success" : "secondary"}>
              {data?.googleConnected ? "Connected" : "Not connected"}
            </Badge>
            {data?.sessionUser?.email ? (
              <span className="text-sm text-muted-foreground">{data.sessionUser.email}</span>
            ) : null}
          </div>

          {!data?.googleAuthConfigured ? (
            <p className="text-sm text-muted-foreground">
              Add Google OAuth values to .env to enable calendar connection.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!data?.googleAuthConfigured}
              onClick={() => void signIn("google")}
            >
              <CalendarCheck className="h-4 w-4" />
              Connect Google Calendar
            </Button>
            {data?.sessionUser ? (
              <Button variant="secondary" onClick={() => void signOut()}>
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {data?.settings ? (
        <Card>
          <CardHeader>
            <CardTitle>Defaults</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center justify-between gap-4 rounded-md border p-3">
              <span>
                <span className="block text-sm font-medium">Auto-sync to Calendar</span>
                <span className="block text-sm text-muted-foreground">
                  Create calendar events automatically when a date/time is detected.
                </span>
              </span>
              <input
                type="checkbox"
                checked={data.settings.autoSyncToCalendar}
                onChange={(event) =>
                  void updateSettings({ autoSyncToCalendar: event.target.checked })
                }
              />
            </label>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="text-sm font-medium">Default duration</span>
                <Select
                  value={String(data.settings.defaultEventDuration)}
                  onChange={(event) =>
                    void updateSettings({ defaultEventDuration: Number(event.target.value) })
                  }
                >
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </Select>
              </label>
              <label className="space-y-2">
                <span className="text-sm font-medium">Timezone</span>
                <Input
                  value={data.settings.timezone}
                  onChange={(event) =>
                    setData((current) =>
                      current
                        ? {
                            ...current,
                            settings: { ...current.settings, timezone: event.target.value }
                          }
                        : current
                    )
                  }
                  onBlur={(event) => void updateSettings({ timezone: event.target.value })}
                />
              </label>
            </div>
            {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
          </CardContent>
        </Card>
      ) : null}
    </main>
  );
}
