
const express = require("express");
const cors = require("cors");
require("dotenv").config();
console.log(
    "Adaption API Key Loaded:",
    !!process.env.ADAPTION_API_KEY
);

const mongoose = require("mongoose");

const app = express();

const monitorRoutes = require("./routes/monitorroutes");
const incidentRoutes = require("./routes/incidentroutes");
const recoveryRoutes = require("./routes/recoveryroutes");
const operationsRoutes = require("./routes/operationsroutes");

const { startMonitoring } = require("./services/monitor");

app.use(cors());
app.use(express.json());

// API Routes
app.use("/api/monitor", monitorRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/recovery", recoveryRoutes);
app.use("/api/operations", operationsRoutes);

// Home API
app.get("/", (req, res) => {
    res.send("Welcome to AOS - SentinelOps AI");
});

// Backend health API
app.get("/api/health", (req, res) => {
    res.json({
        service: "AOS Backend",
        status: "HEALTHY"
    });
});

// Start server after MongoDB connects
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully");

        app.listen(PORT, () => {
            console.log(`AOS Backend running on port ${PORT}`);

            startMonitoring();
        });
    })
    .catch((error) => {
        console.log("MongoDB Connection Failed:", error.message);
    });
