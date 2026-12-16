import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import timetableRoutes from "./routes/timetable.routes.js";
import healthRoutes from "./routes/health.routes.js";

const app = express();
const port = Number(process.env.PORT) || 5001;

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",") ?? "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.use("/api/health", healthRoutes);
app.use("/api/timetable", timetableRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

app.listen(port, () => {
  console.log(`FacultyFlow API running at http://localhost:${port}`);
});
