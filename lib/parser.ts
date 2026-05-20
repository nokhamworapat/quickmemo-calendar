import * as chrono from "chrono-node";
import { parseThaiDateTime } from "@/lib/thai-parser";

export type MemoType = "note" | "task" | "reminder" | "calendar";

export type ParsedMemo = {
  originalText: string;
  title: string;
  type: MemoType;
  content: string;
  detectedDateTime: Date | null;
  confidence: number;
  suggestedCalendarEvent: {
    title: string;
    description: string;
    startDateTime: Date;
    endDateTime: Date;
    timezone: string;
  } | null;
};

const CALENDAR_WORDS = [
  "meeting",
  "call",
  "meet",
  "appointment",
  "follow up",
  "sync",
  "นัด",
  "ประชุม",
  "คุยงาน",
  "โทร",
  "เตือน"
];

const TASK_WORDS = ["task", "todo", "ทำ", "ส่ง", "ซื้อ", "เตรียม", "ตรวจ"];

const NOTE_WORDS = ["idea", "note", "memo", "ไอเดีย", "จด", "บันทึก"];

function includesAny(text: string, words: string[]) {
  const lower = text.toLowerCase();
  return words.some((word) => lower.includes(word.toLowerCase()));
}

function inferType(text: string, detectedDateTime: Date | null): MemoType {
  if (detectedDateTime && includesAny(text, CALENDAR_WORDS)) {
    return "calendar";
  }

  if (detectedDateTime) {
    return "reminder";
  }

  if (includesAny(text, NOTE_WORDS)) {
    return "note";
  }

  if (includesAny(text, TASK_WORDS)) {
    return "task";
  }

  return "note";
}

function cleanEnglishTitle(text: string, parsedDate?: chrono.ParsedResult) {
  let title = text.trim();

  if (parsedDate) {
    for (const component of parsedDate.text.split(/\s+/)) {
      if (component.length > 1) {
        title = title.replace(new RegExp(component.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "");
      }
    }
  }

  return title.replace(/\s+/g, " ").trim() || text.trim();
}

export function parseMemoText(
  text: string,
  options?: { defaultEventDuration?: number; timezone?: string; referenceDate?: Date }
): ParsedMemo {
  const originalText = text.trim();
  const timezone = options?.timezone || process.env.DEFAULT_TIMEZONE || "Asia/Bangkok";
  const duration = options?.defaultEventDuration || 30;
  const referenceDate = options?.referenceDate || new Date();

  if (!originalText) {
    throw new Error("Text is required");
  }

  const thai = parseThaiDateTime(originalText, referenceDate);
  const english = chrono.parse(originalText, referenceDate, { forwardDate: true })[0];

  let detectedDateTime: Date | null = null;
  let title = originalText;
  let confidence = 0;

  if (thai.detected) {
    detectedDateTime = thai.startDateTime;
    title = thai.title;
    confidence = thai.confidence;
  }

  if (english?.start) {
    const englishDate = english.start.date();
    const englishConfidence = english.start.isCertain("hour") ? 0.9 : 0.75;

    if (!detectedDateTime || englishConfidence > confidence) {
      detectedDateTime = englishDate;
      title = cleanEnglishTitle(originalText, english);
      confidence = englishConfidence;
    }
  }

  const type = inferType(originalText, detectedDateTime);
  const endDateTime = detectedDateTime
    ? new Date(detectedDateTime.getTime() + duration * 60 * 1000)
    : null;

  return {
    originalText,
    title,
    type,
    content: originalText,
    detectedDateTime,
    confidence,
    suggestedCalendarEvent:
      detectedDateTime && endDateTime
        ? {
            title,
            description: originalText,
            startDateTime: detectedDateTime,
            endDateTime,
            timezone
          }
        : null
  };
}
