import { prisma } from "../lib/prisma";
import { parseMemoText } from "../lib/parser";

const examples = [
  "Tomorrow 10am call client",
  "พรุ่งนี้ 10 โมง โทรตามงานคุณเอ",
  "ศุกร์นี้ 14:00 ประชุมทีม Creative",
  "วันนี้ 18:00 ซื้อของเข้าห้อง",
  "ไอเดียคอนเทนต์ รีวิวมุมโต๊ะทำงาน",
  "จดงาน: ทำ Key Visual Pride Month",
  "เตือนฉันพรุ่งนี้บ่าย 2 ส่งไฟล์ให้ทีม"
];

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "local@quickmemo.test" },
    update: {},
    create: {
      email: "local@quickmemo.test",
      name: "Local demo"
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

  for (const text of examples) {
    const existing = await prisma.memo.findFirst({
      where: { userId: user.id, originalText: text }
    });

    if (existing) {
      continue;
    }

    const parsed = parseMemoText(text, {
      defaultEventDuration: settings.defaultEventDuration,
      timezone: settings.timezone
    });

    await prisma.memo.create({
      data: {
        userId: user.id,
        originalText: parsed.originalText,
        title: parsed.title,
        type: parsed.type,
        content: parsed.content,
        dueDate: parsed.detectedDateTime,
        startDateTime: parsed.suggestedCalendarEvent?.startDateTime,
        endDateTime: parsed.suggestedCalendarEvent?.endDateTime,
        calendarSyncStatus: "none"
      }
    });
  }

  console.log("Seeded local demo memos.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
