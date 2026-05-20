import { google } from "googleapis";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type CalendarEventInput = {
  title: string;
  description: string;
  startDateTime: Date;
  endDateTime: Date;
  timezone?: string;
};

export class CalendarSyncError extends Error {
  code:
    | "GOOGLE_NOT_CONNECTED"
    | "MISSING_ACCESS_TOKEN"
    | "EXPIRED_TOKEN"
    | "PERMISSION_DENIED"
    | "INVALID_DATE"
    | "API_ERROR";

  constructor(code: CalendarSyncError["code"], message: string) {
    super(message);
    this.name = "CalendarSyncError";
    this.code = code;
  }
}

function getOAuthClient(user: User) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new CalendarSyncError(
      "GOOGLE_NOT_CONNECTED",
      "Please connect Google Calendar first."
    );
  }

  if (!user.googleAccessToken) {
    throw new CalendarSyncError(
      "MISSING_ACCESS_TOKEN",
      "Please connect Google Calendar first."
    );
  }

  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  client.setCredentials({
    access_token: user.googleAccessToken,
    refresh_token: user.googleRefreshToken || undefined
  });

  client.on("tokens", async (tokens) => {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        googleAccessToken: tokens.access_token ?? undefined,
        googleRefreshToken: tokens.refresh_token ?? undefined
      }
    });
  });

  return client;
}

function assertValidDate(date: Date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new CalendarSyncError("INVALID_DATE", "Invalid date for calendar event.");
  }
}

export async function createGoogleCalendarEvent(
  user: User,
  input: CalendarEventInput
) {
  assertValidDate(input.startDateTime);
  assertValidDate(input.endDateTime);

  if (input.endDateTime <= input.startDateTime) {
    throw new CalendarSyncError(
      "INVALID_DATE",
      "Calendar event end time must be after start time."
    );
  }

  try {
    const auth = getOAuthClient(user);
    const calendar = google.calendar({ version: "v3", auth });
    const timezone = input.timezone || process.env.DEFAULT_TIMEZONE || "Asia/Bangkok";

    const response = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary: input.title,
        description: input.description,
        start: {
          dateTime: input.startDateTime.toISOString(),
          timeZone: timezone
        },
        end: {
          dateTime: input.endDateTime.toISOString(),
          timeZone: timezone
        }
      }
    });

    if (!response.data.id) {
      throw new CalendarSyncError("API_ERROR", "Google Calendar did not return an event ID.");
    }

    return response.data;
  } catch (error) {
    if (error instanceof CalendarSyncError) {
      throw error;
    }

    const maybeGoogleError = error as { code?: number; message?: string };

    if (maybeGoogleError.code === 401) {
      throw new CalendarSyncError(
        "EXPIRED_TOKEN",
        "Google access expired. Please reconnect Google Calendar."
      );
    }

    if (maybeGoogleError.code === 403) {
      throw new CalendarSyncError(
        "PERMISSION_DENIED",
        "Google Calendar permission was denied."
      );
    }

    throw new CalendarSyncError(
      "API_ERROR",
      maybeGoogleError.message || "Google Calendar sync failed."
    );
  }
}
