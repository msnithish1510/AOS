
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Store application start time
const startTime = Date.now();

let serviceStatus = "HEALTHY";

// Home route
app.get("/", (req, res) => {
    res.send("Monitored Application is Running!");
});

// Health check
app.get("/health", (req, res) => {
    if (serviceStatus === "CRITICAL") {
        return res.status(503).json({
            service: "Demo Application",
            status: "CRITICAL",
            message: "Application is not healthy"
        });
    }

    res.json({
        service: "Demo Application",
        status: "HEALTHY",
        message: "Application is working normally"
    });
});

// Uptime route
app.get("/uptime", (req, res) => {
    const uptimeSeconds = Math.floor(
        (Date.now() - startTime) / 1000
    );

    const hours = Math.floor(uptimeSeconds / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    const seconds = uptimeSeconds % 60;

    res.json({
        service: "Demo Application",
        uptimeSeconds: uptimeSeconds,
        uptime: `${hours}h ${minutes}m ${seconds}s`
    });
});

// Simulate failure
app.post("/simulate-failure", (req, res) => {
    serviceStatus = "CRITICAL";

    res.json({
        message: "Failure simulated successfully",
        status: serviceStatus
    });
});

// Recover application
app.post("/recover", (req, res) => {
    serviceStatus = "HEALTHY";

    res.json({
        message: "Application recovered successfully",
        status: serviceStatus
    });
});

// Start server
const PORT = 7000;

app.listen(PORT, () => {
    console.log(`Monitored Application running on port ${PORT}`);
});
