/**
 * Route: POST /api/explain
 *
 * Accepts { symptoms: string[] } and returns the explainable diagnosis result.
 */

const express = require("express");
const router = express.Router();
const { diagnose } = require("../modules/explainable/agent");

router.post("/", (req, res) => {
  try {
    const { symptoms } = req.body;

    const result = diagnose(symptoms);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
      });
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error("[ExplainRoute] Unexpected error:", err);
    return res.status(500).json({
      success: false,
      error: "Internal server error while processing diagnosis.",
    });
  }
});

module.exports = router;
