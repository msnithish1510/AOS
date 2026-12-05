
const express = require("express");

const router = express.Router();

const {
    getLatestMetrics,
    getMetricsHistory
} = require("../services/monitor");

// Get latest metrics
router.get("/status", (req, res) => {

    const metrics = getLatestMetrics();

    if (!metrics) {
        return res.status(503).json({
            message: "Monitoring data not available yet"
        });
    }

    res.json(metrics);
});

// Get monitoring history
router.get("/history", (req, res) => {

    res.json({
        totalRecords: getMetricsHistory().length,
        history: getMetricsHistory()
    });
});

module.exports = router;