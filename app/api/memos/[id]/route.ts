import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/current-user";

const updateMemoSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().max(2000).nullable().optional(),
  status: z.enum(["active", "completed", "archived"]).optional(),
  type: z.enum(["note", "task", "reminder", "calendar"]).optional()
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const body = updateMemoSchema.safeParse(await request.json());

  if (!body.success) {
    return NextResponse.json({ error: "Invalid memo update." }, { status: 400 });
  }

  const { user } = await getCurrentUser();
  const memo = await prisma.memo.findFirst({ where: { id, userId: user.id } });

  if (!memo) {
    return NextResponse.json({ error: "Memo not found." }, { status: 404 });
  }

  const updated = await prisma.memo.update({
    where: { id },
    data: body.data
  });

  return NextResponse.json({ memo: updated });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { user } = await getCurrentUser();
  const memo = await prisma.memo.findFirst({ where: { id, userId: user.id } });

  if (!memo) {
    return NextResponse.json({ error: "Memo not found." }, { status: 404 });
  }

  await prisma.memo.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
