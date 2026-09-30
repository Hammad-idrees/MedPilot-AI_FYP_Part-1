const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();
const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const userRoutes = require("./routes/userRoutes");
const adminUserRoutes = require("./routes/adminUserRoutes");
const adminStatsRoutes = require("./routes/adminStatsRoutes");
const clinicalDecisionSupportRoutes = require("./routes/clinicalDecisionSupportRoutes");
const xrayRoutes = require("./routes/xrayRoutes");
const patientRecordRoutes = require("./routes/patientRecordRoutes");
const clinicalDataRoutes = require("./routes/clinicalDataRoutes");
const aiEngineRoutes = require("./routes/aiEngineRoutes");
const medicationSafetyRoutes = require("./routes/medicationSafetyRoutes");
const riskAssessmentRoutes = require("./routes/riskAssessmentRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Security middleware
app.use(helmet());

// CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//--> Routes
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin", adminStatsRoutes);
app.use("/api/clinical-support", clinicalDecisionSupportRoutes);
app.use("/api/xray", xrayRoutes);
app.use("/api/patient-records", patientRecordRoutes);
app.use("/api/clinical-data", clinicalDataRoutes);
app.use("/api/ai-engine", aiEngineRoutes);
app.use("/api/medication-safety", medicationSafetyRoutes);
app.use("/api/predictive", riskAssessmentRoutes);


// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "✅ MedPilot AI Backend is running",
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
