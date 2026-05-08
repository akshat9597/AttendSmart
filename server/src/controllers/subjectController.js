import Subject from "../models/Subject.js";
import { attachAttendanceMetrics } from "../utils/attendance.js";

export async function getSubjects(_req, res, next) {
  try {
    const subjects = await Subject.find().sort({ createdAt: -1 });
    res.json(subjects.map(attachAttendanceMetrics));
  } catch (error) {
    next(error);
  }
}

export async function createSubject(req, res, next) {
  try {
    const subject = await Subject.create(req.body);
    res.status(201).json(attachAttendanceMetrics(subject));
  } catch (error) {
    next(error);
  }
}

export async function updateSubject(req, res, next) {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    res.json(attachAttendanceMetrics(subject));
  } catch (error) {
    next(error);
  }
}

export async function deleteSubject(req, res, next) {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    res.json({ message: "Subject deleted" });
  } catch (error) {
    next(error);
  }
}
