const express = require("express");
const cors = require("cors");
const path = require("path");

// Load environment variables
require("dotenv").config({
  path: path.join(__dirname, ".env")
});

// Database connection
const db = require("./config/db");

// Import routes
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const studySessionRoutes = require("./routes/studySessions");
const subjectRoutes = require("./routes/subjects");
const dailyGoalRoutes = require("./routes/dailyGoals");
const studyMaterialRoutes = require("./routes/studyMaterials");
const quizRoutes = require("./routes/quizzes");
const studyPlanRoutes = require("./routes/studyPlans");
const chatRoutes = require("./routes/chat");

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

const allowedOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL]
  : ["http://localhost:5173"];

app.use(cors({
  origin: allowedOrigins
}));

app.use(express.json({ limit: "1mb" }));

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
  res.send("Welcome to ThePlanner Backend!");
});

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/study-sessions", studySessionRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/daily-goals", dailyGoalRoutes);
app.use("/api/study-materials", studyMaterialRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/study-plans", studyPlanRoutes);
app.use("/api/chat", chatRoutes);

// =====================================
// DATABASE HEALTH CHECK
// =====================================

app.get("/api/health/db", (req, res) => {
  db.query("SELECT 1", (err) => {
    if (err) {
      console.error("Database connection failed:", err);

      return res.status(500).json({
        success: false,
        message: "Database connection failed."
      });
    }

    res.json({
      success: true,
      message: "ThePlanner database connected successfully!"
    });
  });
});

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found."
  });
});

// =====================================
// GLOBAL ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    success: false,
    message: "Something went wrong on the server."
  });
});

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`ThePlanner Server running on port ${PORT}`);
});