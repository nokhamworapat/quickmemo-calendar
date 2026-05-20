import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const LOCAL_USER_EMAIL = "local@quickmemo.test";

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email || LOCAL_USER_EMAIL;

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name: session?.user?.name || undefined,
      image: session?.user?.image || undefined
    },
    create: {
      email,
      name: session?.user?.name || "Local demo",
      image: session?.user?.image
    }
  });

  const settings = await prisma.settings.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      timezone: process.env.DEFAULT_TIMEZONE || "Asia/Bangkok",
      defaultEventDuration: 30
    }
  });

  return { user, settings, isLocalUser: email === LOCAL_USER_EMAIL };
}
