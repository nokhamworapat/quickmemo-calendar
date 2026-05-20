import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/current-user";
import { CalendarSyncError, createGoogleCalendarEvent } from "@/lib/calendar";

const syncSchema = z.object({
  memoId: z.string().min(1)
});

export async function POST(request: Request) {
  const body = syncSchema.safeParse(await request.json());

  if (!body.success) {
    return NextResponse.json({ error: "Memo ID is required." }, { status: 400 });
  }

  const { user, settings } = await getCurrentUser();
  const memo = await prisma.memo.findFirst({
    where: { id: body.data.memoId, userId: user.id }
  });

  if (!memo) {
    return NextResponse.json({ error: "Memo not found." }, { status: 404 });
  }

  if (memo.googleCalendarEventId) {
    return NextResponse.json({ memo, message: "Already synced." });
  }

  if (!memo.startDateTime || !memo.endDateTime) {
    return NextResponse.json({ error: "Memo has no detected date/time." }, { status: 400 });
  }

  await prisma.memo.update({
    where: { id: memo.id },
    data: { calendarSyncStatus: "pending" }
  });

  try {
    const event = await createGoogleCalendarEvent(user, {
      title: memo.title,
      description: memo.originalText,
      startDateTime: memo.startDateTime,
      endDateTime: memo.endDateTime,
      timezone: settings.timezone
    });

    const syncedMemo = await prisma.memo.update({
      where: { id: memo.id },
      data: {
        calendarSyncStatus: "synced",
        googleCalendarEventId: event.id
      }
    });

    return NextResponse.json({ memo: syncedMemo });
  } catch (error) {
    const message =
      error instanceof CalendarSyncError ? error.message : "Google Calendar sync failed.";
    const failedMemo = await prisma.memo.update({
      where: { id: memo.id },
      data: { calendarSyncStatus: "failed" }
    });

    return NextResponse.json(
      { memo: failedMemo, error: message },
      { status: error instanceof CalendarSyncError ? 409 : 500 }
    );
  }
}
