import express from "express";
import { importSetup } from "../controllers/importController.js";

const router = express.Router();

router.post("/setup", importSetup);

export default router;
