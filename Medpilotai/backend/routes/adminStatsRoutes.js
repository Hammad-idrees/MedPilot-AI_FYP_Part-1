const express = require("express");
const { requireAuth, requireSystemAdmin } = require("../middleware/authMiddleware");
const adminStatsController = require("../controllers/adminStatsController");

const router = express.Router();

router.get("/stats", requireAuth, requireSystemAdmin, adminStatsController.getStats);

module.exports = router;

