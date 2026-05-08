import express from "express";
import {
  createSubject,
  deleteSubject,
  getSubjects,
  updateSubject
} from "../controllers/subjectController.js";

const router = express.Router();

router.route("/").get(getSubjects).post(createSubject);
router.route("/:id").put(updateSubject).delete(deleteSubject);

export default router;
