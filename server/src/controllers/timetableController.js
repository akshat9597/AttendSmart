import TimetableEntry from "../models/TimetableEntry.js";

const dayOrder = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7
};

function sortEntries(entries) {
  return entries.sort((a, b) => {
    const dayDiff = dayOrder[a.day] - dayOrder[b.day];
    if (dayDiff !== 0) return dayDiff;
    const orderDiff = Number(a.order || 0) - Number(b.order || 0);
    if (orderDiff !== 0) return orderDiff;
    return String(a.subjectName || "").localeCompare(String(b.subjectName || ""));
  });
}

export async function getTimetableEntries(_req, res, next) {
  try {
    const entries = await TimetableEntry.find();
    res.json(sortEntries(entries.map((entry) => entry.toObject())));
  } catch (error) {
    next(error);
  }
}

export async function createTimetableEntry(req, res, next) {
  try {
    const entry = await TimetableEntry.create(req.body);
    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
}

export async function updateTimetableEntry(req, res, next) {
  try {
    const entry = await TimetableEntry.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!entry) {
      return res.status(404).json({ message: "Timetable entry not found" });
    }

    res.json(entry);
  } catch (error) {
    next(error);
  }
}

export async function deleteTimetableEntry(req, res, next) {
  try {
    const entry = await TimetableEntry.findByIdAndDelete(req.params.id);

    if (!entry) {
      return res.status(404).json({ message: "Timetable entry not found" });
    }

    res.json({ message: "Timetable entry deleted" });
  } catch (error) {
    next(error);
  }
}
