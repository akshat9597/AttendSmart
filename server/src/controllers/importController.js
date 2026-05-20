import Subject from "../models/Subject.js";
import TimetableEntry from "../models/TimetableEntry.js";
import { attachAttendanceMetrics } from "../utils/attendance.js";
import { getRequestUserId } from "../utils/requestUser.js";
import { importAttendanceSetup } from "../services/geminiImportService.js";

export async function importSetup(req, res, next) {
  try {
    const userId = getRequestUserId(req);
    const replaceExisting = req.body.replaceExisting !== false;
    const imported = await importAttendanceSetup({
      file: req.body.file,
      notes: req.body.notes,
      overallAttendance: req.body.overallAttendance
    });

    if (replaceExisting) {
      await Promise.all([
        Subject.deleteMany({ userId }),
        TimetableEntry.deleteMany({ userId })
      ]);
    }

    const subjectsToCreate = imported.subjects.map((subject) => ({
      ...subject,
      userId
    }));
    const timetableToCreate = imported.timetableEntries.map((entry) => ({
      ...entry,
      userId
    }));

    const [createdSubjects, createdTimetableEntries] = await Promise.all([
      subjectsToCreate.length ? Subject.insertMany(subjectsToCreate) : [],
      timetableToCreate.length ? TimetableEntry.insertMany(timetableToCreate) : []
    ]);

    res.status(201).json({
      message: "AI setup imported successfully.",
      summary: imported.summary,
      warnings: imported.warnings,
      subjects: createdSubjects.map(attachAttendanceMetrics),
      timetableEntries: createdTimetableEntries
    });
  } catch (error) {
    next(error);
  }
}
