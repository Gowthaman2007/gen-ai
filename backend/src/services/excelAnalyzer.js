import ExcelJS from "exceljs";

const DAY_NAMES = new Set(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]);
const BREAK_WORDS = /break|lunch|tea|activity hour|extended hour|library|lib/i;

function cellText(value) {
  if (value == null) return "";
  if (typeof value === "object") {
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text).join("").trim();
    if (value.text) return String(value.text).trim();
    if (value.result != null) return String(value.result).trim();
  }
  return String(value).replace(/\s+/g, " ").trim();
}

function parseTimeRange(text) {
  const normalized = text.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
  const match = normalized.match(/(\d{1,2}:\d{2})\s*(am|pm)\s*to\s*(\d{1,2}:\d{2})\s*(am|pm)/i);
  if (!match) return null;
  const toMinutes = (clock, meridiem) => {
    let [hour, minute] = clock.split(":").map(Number);
    if (hour === 12) hour = 0;
    if (meridiem.toLowerCase() === "pm") hour += 12;
    return hour * 60 + minute;
  };
  const start = toMinutes(match[1], match[2]);
  const end = toMinutes(match[3], match[4]);
  return { start, end, label: `${match[1]} ${match[2].toUpperCase()} – ${match[3]} ${match[4].toUpperCase()}` };
}

function getRowText(sheet, rowNumber) {
  const row = sheet.getRow(rowNumber);
  return row.values.slice(1).map(cellText);
}

function findDayColumn(cells) {
  return cells.findIndex((value) => DAY_NAMES.has(value.toLowerCase()));
}

function parseSheet(sheet) {
  const warnings = [];
  const rows = [];
  for (let row = 1; row <= sheet.rowCount; row += 1) rows.push(getRowText(sheet, row));

  const title = rows.slice(0, 6).flat().filter(Boolean).join(" ");
  const firstBlock = rows.slice(0, 8).flat().filter(Boolean).join(" ");
  const venueMatch = firstBlock.match(/(?:Venue\s*:\s*|\n)(AI\s*\d{3}|Spl Lab|Special Lab)/i);
  const defaultVenue = venueMatch?.[1]?.replace(/\s+/g, " ").trim() || null;

  const dayRowIndex = rows.findIndex((row) => row.some((value) => value.toLowerCase() === "day order"));
  if (dayRowIndex < 0) {
    return { sheetName: sheet.name, section: sheet.name, venue: defaultVenue, entries: [], warnings: ["Could not find a Day Order header."] };
  }

  const header = rows[dayRowIndex];
  const timeRowA = rows[dayRowIndex];
  const timeRowB = rows[dayRowIndex + 1] || [];
  const dayIndex = findDayColumn(header);
  const periodColumns = [];

  for (let col = 0; col < Math.max(timeRowA.length, timeRowB.length); col += 1) {
    const time = parseTimeRange(timeRowB[col] || timeRowA[col]);
    const label = timeRowA[col] || timeRowB[col];
    if (time && /^\d+$/.test(label || "")) {
      periodColumns.push({ col, period: Number(label), time });
    }
  }

  if (!periodColumns.length) {
    warnings.push("Could not confidently identify period columns and time ranges.");
  }

  const entries = [];
  for (let rowIndex = dayRowIndex + 2; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const day = row[dayIndex]?.trim();
    if (!DAY_NAMES.has((day || "").toLowerCase())) continue;

    for (const period of periodColumns) {
      const subject = row[period.col] || "";
      if (!subject || BREAK_WORDS.test(subject)) continue;
      entries.push({
        day,
        period: period.period,
        startMinute: period.time.start,
        endMinute: period.time.end,
        time: period.time.label,
        subject,
        section: sheet.name,
        venue: defaultVenue,
        facultyCandidates: [],
        mappingStatus: "needs_faculty_mapping"
      });
    }
  }

  if (!entries.length) warnings.push("No class entries were extracted. Please verify the workbook layout.");
  return { sheetName: sheet.name, section: sheet.name, title, venue: defaultVenue, entries, warnings };
}

export async function analyzeTimetableWorkbook(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheets = workbook.worksheets.map(parseSheet);
  const allEntries = sheets.flatMap((sheet) => sheet.entries);
  const warnings = sheets.flatMap((sheet) => sheet.warnings.map((message) => ({ sheet: sheet.sheetName, message })));

  const sections = sheets.map((sheet) => ({
    name: sheet.sheetName,
    venue: sheet.venue,
    entries: sheet.entries.length
  }));

  return {
    summary: {
      sheets: sheets.length,
      sections: sections.length,
      classEntries: allEntries.length,
      warnings: warnings.length
    },
    sections,
    sheets,
    warnings,
    note: "This first parser extracts section, day, subject, period and section venue. Faculty mapping and detailed multi-venue lab parsing require administrator verification."
  };
}
