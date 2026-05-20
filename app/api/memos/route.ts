import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/current-user";
import { parseMemoText } from "@/lib/parser";
import { CalendarSyncError, createGoogleCalendarEvent } from "@/lib/calendar";

const createMemoSchema = z.object({
  text: z.string().min(1).max(2000),
  syncToCalendar: z.boolean().optional()
});

export async function GET(request: Request) {
  const { user } = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const q = searchParams.get("q");

  const memos = await prisma.memo.findMany({
    where: {
      userId: user.id,
      status: searchParams.get("includeArchived") === "true" ? undefined : { not: "archived" },
      type: type && type !== "all" ? (type as never) : undefined,
      OR: q
        ? [
            { title: { contains: q } },
            { originalText: { contains: q } },
            { content: { contains: q } }
          ]
        : undefined
    },
    orderBy: [{ startDateTime: "asc" }, { createdAt: "desc" }]
  });

  return NextResponse.json({ memos });
}

export async function POST(request: Request) {
  const body = createMemoSchema.safeParse(await request.json());

  if (!body.success) {
    return NextResponse.json({ error: "Please enter a memo." }, { status: 400 });
  }

  const { user, settings } = await getCurrentUser();
  const parsed = parseMemoText(body.data.text, {
    defaultEventDuration: settings.defaultEventDuration,
    timezone: settings.timezone
  });

  const shouldSync = Boolean(
    parsed.suggestedCalendarEvent && (body.data.syncToCalendar || settings.autoSyncToCalendar)
  );

  const memo = await prisma.memo.create({
    data: {
      userId: user.id,
      originalText: parsed.originalText,
      title: parsed.title,
      type: parsed.type,
      content: parsed.content,
      dueDate: parsed.detectedDateTime,
      startDateTime: parsed.suggestedCalendarEvent?.startDateTime,
      endDateTime: parsed.suggestedCalendarEvent?.endDateTime,
      calendarSyncStatus: shouldSync ? "pending" : "none"
    }
  });

  if (!shouldSync || !parsed.suggestedCalendarEvent) {
    return NextResponse.json({ memo, parsed }, { status: 201 });
  }

  try {
    const event = await createGoogleCalendarEvent(user, parsed.suggestedCalendarEvent);
    const syncedMemo = await prisma.memo.update({
      where: { id: memo.id },
      data: {
        calendarSyncStatus: "synced",
        googleCalendarEventId: event.id
      }
    });

    return NextResponse.json({ memo: syncedMemo, parsed }, { status: 201 });
  } catch (error) {
    const syncError =
      error instanceof CalendarSyncError ? error.message : "Google Calendar sync failed.";
    const failedMemo = await prisma.memo.update({
      where: { id: memo.id },
      data: { calendarSyncStatus: "failed" }
    });

    return NextResponse.json(
      { memo: failedMemo, parsed, syncError },
      { status: error instanceof CalendarSyncError ? 409 : 500 }
    );
  }
}
