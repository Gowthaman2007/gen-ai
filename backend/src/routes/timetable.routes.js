import { Router } from "express";
import multer from "multer";
import { analyzeTimetableWorkbook } from "../services/excelAnalyzer.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const valid = file.originalname.toLowerCase().endsWith(".xlsx");
    cb(valid ? null : new Error("Please upload an .xlsx workbook"), valid);
  }
});

router.post("/analyze", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Workbook file is required" });
    const result = await analyzeTimetableWorkbook(req.file.buffer);
    res.json({ success: true, filename: req.file.originalname, ...result });
  } catch (error) {
    next(error);
  }
});

export default router;
