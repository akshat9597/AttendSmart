import { randomUUID } from "crypto";
import { unlink, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { GoogleGenAI, createPartFromUri } from "@google/genai";

const supportedDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const importSchema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    warnings: {
      type: "array",
      items: { type: "string" }
    },
    subjects: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          totalClasses: { type: ["integer", "null"] },
          attendedClasses: { type: ["integer", "null"] },
          requiredPercentage: { type: ["number", "null"] },
          attendancePercentage: { type: ["number", "null"] }
        },
        required: ["name", "totalClasses", "attendedClasses", "requiredPercentage", "attendancePercentage"],
        additionalProperties: false
      }
    },
    timetable: {
      type: "array",
      items: {
        type: "object",
        properties: {
          day: {
            type: "string",
            enum: supportedDays
          },
          subjects: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["day", "subjects"],
        additionalProperties: false
      }
    }
  },
  required: ["summary", "warnings", "subjects", "timetable"],
  additionalProperties: false
};

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    const error = new Error(
      "Gemini is not configured yet. Add GEMINI_API_KEY to server/.env first."
    );
    error.statusCode = 500;
    throw error;
  }

  return new GoogleGenAI({ apiKey });
}

function normaliseRequiredPercentage(value) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return 75;
  return Math.max(1, Math.min(100, Number(numberValue.toFixed(2))));
}

function deriveCounts(totalClasses, attendedClasses, attendancePercentage) {
  const totalValue = Number(totalClasses);
  const attendedValue = Number(attendedClasses);

  if (
    Number.isFinite(totalValue) &&
    Number.isFinite(attendedValue) &&
    totalValue >= 0 &&
    attendedValue >= 0
  ) {
    const safeTotal = Math.max(0, Math.round(totalValue));
    const safeAttended = Math.min(safeTotal, Math.max(0, Math.round(attendedValue)));
    return {
      totalClasses: safeTotal,
      attendedClasses: safeAttended
    };
  }

  const percentageValue = Number(attendancePercentage);
  if (Number.isFinite(percentageValue) && percentageValue >= 0) {
    const safePercentage = Math.max(0, Math.min(100, percentageValue));
    return {
      totalClasses: 100,
      attendedClasses: Math.round(safePercentage)
    };
  }

  return {
    totalClasses: 0,
    attendedClasses: 0
  };
}

function normaliseImportedData(rawData = {}) {
  const warnings = Array.isArray(rawData.warnings)
    ? rawData.warnings
        .map((warning) => String(warning || "").trim())
        .filter(Boolean)
    : [];
  const subjectsByName = new Map();

  for (const subject of Array.isArray(rawData.subjects) ? rawData.subjects : []) {
    const name = String(subject?.name || "").trim();
    if (!name) continue;

    const counts = deriveCounts(
      subject.totalClasses,
      subject.attendedClasses,
      subject.attendancePercentage
    );

    subjectsByName.set(name.toLowerCase(), {
      name,
      totalClasses: counts.totalClasses,
      attendedClasses: counts.attendedClasses,
      requiredPercentage: normaliseRequiredPercentage(subject.requiredPercentage)
    });
  }

  const timetableEntries = [];
  const dayOrder = new Map(supportedDays.map((day, index) => [day, index]));

  for (const dayBlock of Array.isArray(rawData.timetable) ? rawData.timetable : []) {
    const day = String(dayBlock?.day || "").trim();
    if (!dayOrder.has(day)) continue;

    const daySubjects = Array.isArray(dayBlock.subjects) ? dayBlock.subjects : [];
    daySubjects.forEach((subjectName, index) => {
      const cleanedName = String(subjectName || "").trim();
      if (!cleanedName) return;

      if (!subjectsByName.has(cleanedName.toLowerCase())) {
        subjectsByName.set(cleanedName.toLowerCase(), {
          name: cleanedName,
          totalClasses: 0,
          attendedClasses: 0,
          requiredPercentage: 75
        });
        warnings.push(
          `${cleanedName} was found in the timetable but had no attendance details, so it was added with 0/0 attendance.`
        );
      }

      timetableEntries.push({
        day,
        subjectName: cleanedName,
        order: index
      });
    });
  }

  const subjects = Array.from(subjectsByName.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  timetableEntries.sort((a, b) => {
    const dayDiff = dayOrder.get(a.day) - dayOrder.get(b.day);
    if (dayDiff !== 0) return dayDiff;
    return a.order - b.order;
  });

  return {
    summary: String(rawData.summary || "").trim(),
    warnings,
    subjects,
    timetableEntries
  };
}

async function uploadSourceFile(ai, file) {
  if (!file?.data || !file?.mimeType) {
    return null;
  }

  const buffer = Buffer.from(file.data, "base64");
  const tempPath = path.join(
    os.tmpdir(),
    `attendsmart-${randomUUID()}-${file.fileName || "upload"}`
  );

  await writeFile(tempPath, buffer);

  try {
    return await ai.files.upload({
      file: tempPath,
      config: {
        mimeType: file.mimeType
      }
    });
  } finally {
    await unlink(tempPath).catch(() => {});
  }
}

export async function importAttendanceSetup({ file, notes, overallAttendance }) {
  const ai = getClient();
  const model = process.env.GEMINI_MODEL || "gemini-2.5-pro";
  const trimmedNotes = String(notes || "").trim();
  const overallValue =
    overallAttendance === null || overallAttendance === undefined || overallAttendance === ""
      ? null
      : Number(overallAttendance);

  if (!trimmedNotes && !file?.data) {
    const error = new Error("Add attendance details or upload a timetable first.");
    error.statusCode = 400;
    throw error;
  }

  const uploadedFile = await uploadSourceFile(ai, file);
  const prompt = [
    "You are extracting onboarding data for a college attendance tracking app.",
    "Return only JSON matching the provided schema.",
    "Tasks:",
    "1. Extract every distinct subject name from the attendance details and uploaded timetable/document.",
    "2. Prefer exact attended and total class counts when they are present.",
    "3. If a subject only has a percentage and no counts, estimate using totalClasses=100 and attendedClasses=rounded percentage, and mention that estimation in warnings.",
    "4. Use requiredPercentage=75 unless the input explicitly says otherwise.",
    "5. Build a weekly timetable using weekdays Monday to Sunday and keep subjects in the order they appear for each day.",
    "6. Ignore clock times after using them to preserve class order.",
    "7. Use the provided overall attendance only as a consistency hint. Do not invent impossible values just to force an exact match.",
    "",
    `Overall attendance hint: ${Number.isFinite(overallValue) ? `${overallValue}%` : "Not provided"}`,
    "",
    "Attendance notes and manual input:",
    trimmedNotes || "No manual attendance notes were provided."
  ].join("\n");

  const parts = [{ text: prompt }];
  if (uploadedFile?.uri && uploadedFile?.mimeType) {
    parts.push(createPartFromUri(uploadedFile.uri, uploadedFile.mimeType));
  }

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts }],
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: importSchema,
      temperature: 0.1
    }
  });

  let parsed;
  try {
    parsed = JSON.parse(response.text || "{}");
  } catch {
    const error = new Error("Gemini returned an unreadable setup response.");
    error.statusCode = 502;
    throw error;
  }

  return normaliseImportedData(parsed);
}
