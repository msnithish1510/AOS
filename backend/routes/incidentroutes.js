
const express = require("express");
const router = express.Router();

const Incident = require("../models/incident");

// Get all incidents
router.get("/", async (req, res) => {
    try {
        const incidents = await Incident.find()
            .sort({ firstDetected: -1 });

        res.json({
            totalIncidents: incidents.length,
            incidents: incidents
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch incidents"
        });
    }
});

// Get only active incidents
router.get("/active", async (req, res) => {
    try {
        const incidents = await Incident.find({
            status: "OPEN"
        }).sort({ firstDetected: -1 });

        res.json({
            totalActive: incidents.length,
            incidents: incidents
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch active incidents"
        });
    }
});

module.exports = router;
