import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions, isGoogleAuthConfigured } from "@/lib/auth";
import { getCurrentUser } from "@/lib/current-user";

const settingsSchema = z.object({
  autoSyncToCalendar: z.boolean().optional(),
  defaultEventDuration: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)]).optional(),
  timezone: z.string().min(1).max(80).optional()
});

export async function GET() {
  const session = await getServerSession(authOptions);
  const { user, settings, isLocalUser } = await getCurrentUser();

  return NextResponse.json({
    settings,
    googleConnected: Boolean(!isLocalUser && user.googleAccessToken),
    googleAuthConfigured: isGoogleAuthConfigured(),
    sessionUser: session?.user || null
  });
}

export async function PATCH(request: Request) {
  const body = settingsSchema.safeParse(await request.json());

  if (!body.success) {
    return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  }

  const { user } = await getCurrentUser();
  const settings = await prisma.settings.update({
    where: { userId: user.id },
    data: body.data
  });

  return NextResponse.json({ settings });
}
