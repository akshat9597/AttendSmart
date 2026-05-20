import Subject from "../models/Subject.js";
import { attachAttendanceMetrics } from "../utils/attendance.js";
import { claimLegacyRecordsForDemo, getRequestUserId } from "../utils/requestUser.js";

export async function getSubjects(req, res, next) {
  try {
    const userId = getRequestUserId(req);
    await claimLegacyRecordsForDemo(Subject, userId);
    const subjects = await Subject.find({ userId }).sort({ createdAt: -1 });
    res.json(subjects.map(attachAttendanceMetrics));
  } catch (error) {
    next(error);
  }
}

export async function createSubject(req, res, next) {
  try {
    const userId = getRequestUserId(req);
    const { userId: _ignoredUserId, ...subjectData } = req.body;
    const subject = await Subject.create({
      ...subjectData,
      userId
    });
    res.status(201).json(attachAttendanceMetrics(subject));
  } catch (error) {
    next(error);
  }
}

export async function updateSubject(req, res, next) {
  try {
    const userId = getRequestUserId(req);
    const { userId: _ignoredUserId, ...subjectData } = req.body;
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId },
      subjectData,
      {
        new: true,
        runValidators: true
      }
    );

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
    const userId = getRequestUserId(req);
    const subject = await Subject.findOneAndDelete({
      _id: req.params.id,
      userId
    });

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    res.json({ message: "Subject deleted" });
  } catch (error) {
    next(error);
  }
}
