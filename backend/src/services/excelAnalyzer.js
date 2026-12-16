import ExcelJS from "exceljs";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const BREAK_WORDS = /^(break|tea break|lunch break|activity hour|extended hour|lib|library|coe(?:\s*\/.*)?|free)$/i;

function textOf(value) {
  if (value == null) return "";
  if (typeof value === "object") {
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text).join("");
    if (value.text) return String(value.text);
    if (value.result != null) return String(value.result);
  }
  return String(value);
}
function clean(value) {
  return textOf(value).replace(/\r/g, "").replace(/[ \t]+/g, " ").trim();
}
function normalizeKey(value) {
  return clean(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function parseTimeRange(value) {
  const raw = clean(value).replace(/\n/g, " ").replace(/\s+/g, " ");
  const match = raw.match(/(\d{1,2})[.:](\d{2})\s*(am|pm)\s*to\s*(\d{1,2})[.:](\d{2})\s*(am|pm)/i);
  if (!match) return null;
  const toMinutes = (hourText, minuteText, meridiem) => {
    let hour = Number(hourText) % 12;
    if (meridiem.toLowerCase() === "pm") hour += 12;
    return hour * 60 + Number(minuteText);
  };
  const start = toMinutes(match[1], match[2], match[3]);
  const end = toMinutes(match[4], match[5], match[6]);
  return {
    startMinute: start,
    endMinute: end,
    label: `${match[1].padStart(2, "0")}:${match[2]} ${match[3].toUpperCase()} – ${match[4].padStart(2, "0")}:${match[5]} ${match[6].toUpperCase()}`,
    raw
  };
}
function extractPeople(raw) {
  const value = clean(raw);
  if (!value || /class advisor|class tutors|advisor\/tutor/i.test(value)) return [];
  // Faculty names in the workbook are generally prefixed by Dr., Mr., Ms. or Mrs.
  const chunks = value.split(/(?=(?:Dr\.?|Mr\.?|Ms\.?|Mrs\.?)\s*)/i).map((x) => x.trim()).filter(Boolean);
  return [...new Set(chunks.map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => /^(Dr\.?|Mr\.?|Ms\.?|Mrs\.?)/i.test(x)))];
}
function extractVenue(value) {
  const match = clean(value).match(/venue\s*:\s*([^\n,;]+)/i);
  return match?.[1]?.trim() || null;
}
function getCell(sheet, row, col) {
  return clean(sheet.getCell(row, col).value);
}
function parseSheet(sheet) {
  const warnings = [];
  const headerRow = (() => {
    for (let r = 1; r <= Math.min(sheet.rowCount, 30); r += 1) {
      if (normalizeKey(getCell(sheet, r, 1)) === "day order") return r;
    }
    return null;
  })();
  const sectionCell = getCell(sheet, 5, 1);
  const section = sectionCell.split("\n")[0]?.trim() || sheet.name;
  const sectionVenue = extractVenue(sectionCell) || sectionCell.match(/\bAI\s*\d{3}\b|\bSpl Lab\b/i)?.[0] || null;

  if (!headerRow) {
    return { sheetName: sheet.name, section, venue: sectionVenue, entries: [], warnings: ["Could not find the Day Order row in column A."] };
  }

  const timeRow = headerRow + 1;
  const periods = [];
  for (let col = 1; col <= sheet.columnCount; col += 1) {
    const periodLabel = getCell(sheet, headerRow, col);
    if (!/^\d+$/.test(periodLabel)) continue;
    const time = parseTimeRange(sheet.getCell(timeRow, col).value) || parseTimeRange(sheet.getCell(headerRow, col).value);
    if (!time) {
      warnings.push(`Period ${periodLabel}: time range is missing or unreadable in column ${col}.`);
      continue;
    }
    const duration = time.endMinute - time.startMinute;
    if (duration <= 0 || duration > 120) {
      warnings.push(`Period ${periodLabel}: unusual duration (${duration} minutes) from "${time.raw}". Please verify this time.`);
    }
    periods.push({ column: col, period: Number(periodLabel), ...time });
  }

  const courseHeaderRow = (() => {
    for (let r = timeRow + 1; r <= sheet.rowCount; r += 1) {
      if (normalizeKey(getCell(sheet, r, 1)) === "short name") return r;
    }
    return null;
  })();

  const courseMap = new Map();
  if (courseHeaderRow) {
    for (let r = courseHeaderRow + 1; r <= sheet.rowCount; r += 1) {
      const shortName = getCell(sheet, r, 1);
      if (!shortName) continue;
      if (/^(theory courses|theory cum|additional hours|project work|open elective)/i.test(shortName)) continue;
      const courseTitle = getCell(sheet, r, 2);
      const facultyRaw = getCell(sheet, r, 6);
      const faculty = extractPeople(facultyRaw);
      const venue = extractVenue(courseTitle);
      courseMap.set(normalizeKey(shortName), {
        shortName,
        courseTitle: courseTitle.replace(/\n/g, " "),
        faculty,
        facultyRaw,
        venue
      });
    }
  } else {
    warnings.push("Could not find the Short Name / Faculty Incharge course mapping table.");
  }

  const entries = [];
  const dayStartRow = timeRow + 1;
  const dayEndRow = courseHeaderRow ? courseHeaderRow - 1 : sheet.rowCount;
  for (let r = dayStartRow; r <= dayEndRow; r += 1) {
    const day = getCell(sheet, r, 1);
    if (!DAYS.includes(day.toLowerCase())) continue;

    for (const period of periods) {
      const subject = getCell(sheet, r, period.column);
      if (!subject || BREAK_WORDS.test(subject)) continue;
      const course = courseMap.get(normalizeKey(subject));
      const faculty = course?.faculty || [];
      const venue = course?.venue || sectionVenue || null;
      const entryWarnings = [];
      if (!course) entryWarnings.push(`No course-table match found for "${subject}".`);
      if (course && !faculty.length) entryWarnings.push("Faculty Incharge is blank or could not be parsed.");
      if (!venue) entryWarnings.push("Venue is not specified; administrator verification required.");

      entries.push({
        day: day[0].toUpperCase() + day.slice(1).toLowerCase(),
        dayOrder: r - dayStartRow + 1,
        period: period.period,
        startMinute: period.startMinute,
        endMinute: period.endMinute,
        time: period.label,
        subject,
        courseTitle: course?.courseTitle || null,
        section,
        venue,
        facultyCandidates: faculty,
        facultyRaw: course?.facultyRaw || null,
        mappingStatus: !course ? "course_mapping_missing" : faculty.length ? "needs_admin_confirmation" : "needs_faculty_mapping",
        warnings: entryWarnings
      });
    }
  }

  // Detect overlapping period definitions in the sheet. These are source-data warnings, not silently corrected.
  const sorted = [...periods].sort((a, b) => a.startMinute - b.startMinute);
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i].startMinute < sorted[i - 1].endMinute) {
      warnings.push(`Periods ${sorted[i - 1].period} and ${sorted[i].period} overlap according to the Excel timings.`);
    }
  }
  if (!entries.length) warnings.push("No class entries were extracted from the weekday rows.");
  return { sheetName: sheet.name, section, venue: sectionVenue, periods, entries, warnings };
}

export async function analyzeTimetableWorkbook(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheets = workbook.worksheets.map(parseSheet);
  const allEntries = sheets.flatMap((sheet) => sheet.entries);
  const facultySet = new Set(allEntries.flatMap((entry) => entry.facultyCandidates));
  const unmapped = allEntries.filter((entry) => !entry.facultyCandidates.length);
  const warnings = sheets.flatMap((sheet) => sheet.warnings.map((message) => ({ sheet: sheet.sheetName, message })));
  const entryWarnings = allEntries.flatMap((entry) => entry.warnings.map((message) => ({ sheet: entry.section, day: entry.day, period: entry.period, message })));

  return {
    summary: {
      sheets: sheets.length,
      sections: sheets.length,
      classEntries: allEntries.length,
      facultyIdentified: facultySet.size,
      entriesNeedingFacultyReview: allEntries.filter((entry) => entry.mappingStatus === "needs_admin_confirmation").length,
      unmappedEntries: unmapped.length,
      warnings: warnings.length + entryWarnings.length
    },
    sections: sheets.map((sheet) => ({ name: sheet.section, venue: sheet.venue, entries: sheet.entries.length })),
    faculty: [...facultySet].sort(),
    sheets,
    warnings: [...warnings, ...entryWarnings],
    note: "Faculty names are extracted from the Faculty Incharge course table. Entries with multiple faculty members, missing mappings, unusual period times or unclear venues must be confirmed by an administrator before reminders are activated."
  };
}
