import express from "express";
import {
  createTimetableEntry,
  deleteTimetableEntry,
  getTimetableEntries,
  updateTimetableEntry
} from "../controllers/timetableController.js";

const router = express.Router();

router.route("/").get(getTimetableEntries).post(createTimetableEntry);
router.route("/:id").put(updateTimetableEntry).delete(deleteTimetableEntry);

export default router;
