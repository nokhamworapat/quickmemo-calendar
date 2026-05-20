import assert from "node:assert/strict";
import { parseMemoText } from "../lib/parser";
import { parseThaiDateTime } from "../lib/thai-parser";

const referenceDate = new Date("2026-05-18T09:00:00+07:00");

const thaiTomorrow = parseThaiDateTime(
  "พรุ่งนี้ 10 โมง โทรตามงานคุณเอ",
  referenceDate
);
assert.equal(thaiTomorrow.detected, true);
assert.equal(thaiTomorrow.startDateTime?.getHours(), 10);
assert.match(thaiTomorrow.title, /โทรตามงานคุณเอ/);

const thaiFriday = parseThaiDateTime("ศุกร์นี้ 14:00 ประชุมทีม Creative", referenceDate);
assert.equal(thaiFriday.detected, true);
assert.equal(thaiFriday.startDateTime?.getDay(), 5);
assert.equal(thaiFriday.startDateTime?.getHours(), 14);

const english = parseMemoText("Tomorrow 10am call client", { referenceDate });
assert.equal(english.type, "calendar");
assert.ok(english.detectedDateTime);
assert.ok(english.suggestedCalendarEvent);

const note = parseMemoText("ไอเดียคอนเทนต์ รีวิวมุมโต๊ะทำงาน", { referenceDate });
assert.equal(note.type, "note");
assert.equal(note.detectedDateTime, null);

const reminder = parseMemoText("เตือนฉันพรุ่งนี้บ่าย 2 ส่งไฟล์ให้ทีม", {
  referenceDate
});
assert.ok(reminder.detectedDateTime);
assert.equal(reminder.detectedDateTime?.getHours(), 14);

console.log("Parser tests passed.");
