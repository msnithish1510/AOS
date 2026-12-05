
const Incident = require("../models/incident");

const {
    analyzeRootCause
} = require("./rootcauseagent");

const {
    getAIDiagnosis
} = require("./aidiagnosis");

async function recordIncident(metrics) {

    try {

        const serviceName =
            metrics.service || "Demo Application";

        // Find an existing open incident
        const existingIncident = await Incident.findOne({
            service: serviceName,
            status: "OPEN"
        });

        // Resolve incident when service becomes healthy
        if (metrics.status === "HEALTHY") {

            if (existingIncident) {

                existingIncident.status = "RESOLVED";
                existingIncident.resolvedAt = new Date();

                await existingIncident.save();

                console.log("[AOS] Incident resolved:", serviceName);
            }

            return;
        }

        // Generate rule-based root cause
        const rootCause = analyzeRootCause(metrics);

        const message =
            metrics.anomalies && metrics.anomalies.length > 0
                ? metrics.anomalies.join(", ")
                : metrics.errorMessage || "Service health check failed";

        let incident;

        if (existingIncident) {

            const severityChanged =
                existingIncident.severity !== metrics.status;

            existingIncident.severity = metrics.status;
            existingIncident.message = message;
            existingIncident.lastDetected = new Date();
            existingIncident.latestMetrics = metrics;
            existingIncident.rootCause = rootCause;

            incident = existingIncident;

            await incident.save();

            // Run AI again only when severity changes
            if (severityChanged) {
                incident.aiDiagnosis = await getAIDiagnosis(
                    JSON.stringify(metrics)
                );

                incident.aiAnalyzedAt = new Date();

                await incident.save();
            }

        } else {

            // Create new incident
            incident = new Incident({

                service: serviceName,

                severity: metrics.status,

                message: message,

                latestMetrics: metrics,

                rootCause: rootCause

            });

           // Save incident first to prevent duplicates
await incident.save();

console.log("[AOS] Incident saved. Starting AI diagnosis...");

// Generate AI diagnosis
// Save the exact metrics used for AI diagnosis
incident.aiAnalyzedMetrics = { ...metrics };

incident.aiDiagnosis = await getAIDiagnosis(
    JSON.stringify(incident.aiAnalyzedMetrics)
);

incident.aiAnalyzedAt = new Date();

await incident.save();

console.log("[AOS] AI diagnosis saved successfully.");

            console.log("[AOS] New incident created:", serviceName);
        }

    } catch (error) {

        console.log(
            "Incident tracking error:",
            error.message
        );
    }
}

module.exports = { recordIncident };
