export type ThaiParseResult = {
  detected: boolean;
  title: string;
  startDateTime: Date | null;
  confidence: number;
};

const THAI_WEEKDAYS: Record<string, number> = {
  "อาทิตย์": 0,
  "จันทร์": 1,
  "อังคาร": 2,
  "พุธ": 3,
  "พฤหัส": 4,
  "พฤหัสบดี": 4,
  "ศุกร์": 5,
  "เสาร์": 6
};

const THAI_NUMBERS: Record<string, number> = {
  "หนึ่ง": 1,
  "นึง": 1,
  "สอง": 2,
  "สาม": 3,
  "สี่": 4,
  "ห้า": 5,
  "หก": 6,
  "เจ็ด": 7,
  "แปด": 8,
  "เก้า": 9,
  "สิบ": 10,
  "สิบเอ็ด": 11,
  "สิบสอง": 12
};

function startOfToday(referenceDate: Date) {
  const date = new Date(referenceDate);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function nextWeekday(referenceDate: Date, targetDay: number, nextWeek: boolean) {
  const base = startOfToday(referenceDate);
  const currentDay = base.getDay();
  let diff = (targetDay - currentDay + 7) % 7;

  if (nextWeek) {
    diff = diff === 0 ? 7 : diff + 7;
  }

  return addDays(base, diff);
}

function applyTime(date: Date, hour: number, minute = 0) {
  const result = new Date(date);
  result.setHours(hour, minute, 0, 0);
  return result;
}

function parseThaiNumber(raw: string) {
  const normalized = raw.trim();
  const asNumber = Number(normalized);
  if (Number.isFinite(asNumber)) {
    return asNumber;
  }

  return THAI_NUMBERS[normalized] ?? null;
}

function detectDate(text: string, referenceDate: Date) {
  const today = startOfToday(referenceDate);

  if (text.includes("มะรืน")) {
    return { date: addDays(today, 2), confidence: 0.9 };
  }

  if (text.includes("พรุ่งนี้")) {
    return { date: addDays(today, 1), confidence: 0.9 };
  }

  if (text.includes("วันนี้")) {
    return { date: today, confidence: 0.85 };
  }

  for (const [name, day] of Object.entries(THAI_WEEKDAYS)) {
    const dayPattern = new RegExp(`(?:วัน)?${name}(นี้|หน้า)?`);
    const match = text.match(dayPattern);

    if (match) {
      return {
        date: nextWeekday(referenceDate, day, match[1] === "หน้า"),
        confidence: match[1] ? 0.85 : 0.72
      };
    }
  }

  return { date: null, confidence: 0 };
}

function detectTime(text: string) {
  const colonTime = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  if (colonTime) {
    return {
      hour: Number(colonTime[1]),
      minute: Number(colonTime[2]),
      confidence: 0.92
    };
  }

  if (text.includes("ก่อนนอน")) {
    return { hour: 22, minute: 0, confidence: 0.75 };
  }

  if (text.includes("ตอนเช้า")) {
    return { hour: 9, minute: 0, confidence: 0.7 };
  }

  if (text.includes("ตอนบ่าย")) {
    return { hour: 13, minute: 0, confidence: 0.7 };
  }

  if (text.includes("ตอนเย็น")) {
    return { hour: 18, minute: 0, confidence: 0.7 };
  }

  const afternoon = text.match(/บ่าย\s*([0-9]+|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก)/);
  if (afternoon) {
    const hour = parseThaiNumber(afternoon[1]);
    if (hour !== null) {
      return { hour: hour === 12 ? 12 : hour + 12, minute: 0, confidence: 0.86 };
    }
  }

  const evening = text.match(/([0-9]+|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|สิบเอ็ด|สิบสอง)\s*โมงเย็น/);
  if (evening) {
    const hour = parseThaiNumber(evening[1]);
    if (hour !== null) {
      return { hour: hour < 12 ? hour + 12 : hour, minute: 0, confidence: 0.86 };
    }
  }

  const oclock = text.match(/([0-9]+|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|สิบเอ็ด|สิบสอง)\s*โมง/);
  if (oclock) {
    const hour = parseThaiNumber(oclock[1]);
    if (hour !== null) {
      return { hour, minute: 0, confidence: 0.78 };
    }
  }

  return { hour: null, minute: 0, confidence: 0 };
}

function cleanTitle(text: string) {
  return text
    .replace(/วันนี้|พรุ่งนี้|มะรืน/g, "")
    .replace(/(?:วัน)?(?:จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์|อาทิตย์)(?:นี้|หน้า)?/g, "")
    .replace(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g, "")
    .replace(/บ่าย\s*([0-9]+|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก)/g, "")
    .replace(/([0-9]+|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|สิบเอ็ด|สิบสอง)\s*โมงเย็น/g, "")
    .replace(/([0-9]+|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|สิบเอ็ด|สิบสอง)\s*โมง/g, "")
    .replace(/ตอนเช้า|ตอนบ่าย|ตอนเย็น|ก่อนนอน/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseThaiDateTime(
  text: string,
  referenceDate = new Date()
): ThaiParseResult {
  const dateResult = detectDate(text, referenceDate);
  const timeResult = detectTime(text);
  const hasDate = Boolean(dateResult.date);
  const hasTime = timeResult.hour !== null;

  if (!hasDate && !hasTime) {
    return {
      detected: false,
      title: text.trim(),
      startDateTime: null,
      confidence: 0
    };
  }

  const date = dateResult.date ?? startOfToday(referenceDate);
  const hour = timeResult.hour ?? 9;
  const minute = timeResult.minute ?? 0;
  const title = cleanTitle(text) || text.trim();
  const confidence = Math.min(
    0.98,
    Math.max(dateResult.confidence, timeResult.confidence) +
      (hasDate && hasTime ? 0.08 : 0)
  );

  return {
    detected: true,
    title,
    startDateTime: applyTime(date, hour, minute),
    confidence
  };
}
