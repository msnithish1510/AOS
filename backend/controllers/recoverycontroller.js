
const Incident = require("../models/incident");

const {
    generateRecoveryPlan
} = require("../services/recoveryplanner");

// Small delay function
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}


// AGENT 2: Generate AI Recovery Plan
async function createRecoveryPlan(req, res) {
    try {
        const { incidentId } = req.body;

        const incident = await Incident.findOne({
            _id: incidentId,
            status: "OPEN"
        });

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "No active incident found."
            });
        }

        console.log("[AOS] Agent 2: Creating recovery plan...");

        const plan = await generateRecoveryPlan({
            service: incident.service,
            severity: incident.severity,
            message: incident.message,
            latestMetrics: incident.latestMetrics,
            rootCause: incident.rootCause,
            aiDiagnosis: incident.aiDiagnosis
        });

        res.json({
            success: true,
            agent: "Recovery Planning Agent",
            incidentId: incident._id,
            recoveryPlan: plan,
            requiresHumanApproval: true
        });

        console.log("[AOS] Agent 2: Recovery plan generated.");

    } catch (error) {
        console.log("Recovery Planning Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Recovery planning failed.",
            error: error.message
        });
    }
}


// AGENT 3: Recovery Execution and Verification
async function requestRecovery(req, res) {
    try {
        const { incidentId, approved, action } = req.body;

        // Find active incident
        const incident = await Incident.findOne({
            _id: incidentId,
            status: "OPEN"
        });

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "No active incident found."
            });
        }

        // Check human approval
        if (approved !== true) {
            return res.status(403).json({
                success: false,
                message: "Human approval is required."
            });
        }

        // Validate recovery action
        if (action !== "RESTART_SERVICE") {
            return res.status(400).json({
                success: false,
                message: "Invalid recovery action."
            });
        }

        console.log("[AOS] Agent 3: Recovery started.");

        // Step 1: Execute simulated recovery
        const recoveryResponse = await fetch(
            "http://127.0.0.1:7000/recover",
            {
                method: "POST"
            }
        );

        const recoveryResult = await recoveryResponse.json();

        if (!recoveryResponse.ok) {
            return res.status(500).json({
                success: false,
                message: "Recovery execution failed.",
                recoveryResult
            });
        }

        console.log("[AOS] Agent 3: Recovery action completed.");

        // Step 2: Verify service health five times
        const verificationChecks = [];

        let consecutiveSuccess = true;

        for (let i = 1; i <= 5; i++) {

            try {
                const healthResponse = await fetch(
                    "http://127.0.0.1:7000/health"
                );

                const health = await healthResponse.json();

                const checkPassed = healthResponse.status === 200;

                verificationChecks.push({
                    check: i,
                    httpStatus: healthResponse.status,
                    status: health.status || health.serviceStatus || "UNKNOWN",
                    passed: checkPassed
                });

                if (!checkPassed) {
                    consecutiveSuccess = false;
                    break;
                }

            } catch (error) {

                consecutiveSuccess = false;

                verificationChecks.push({
                    check: i,
                    passed: false,
                    error: error.message
                });

                break;
            }

            // Wait one second before the next check
            if (i < 5) {
                await delay(1000);
            }
        }

        console.log(
            "[AOS] Agent 3: Verification completed."
        );

        // Step 3: Check whether all five health checks passed
        const allChecksPassed =
            consecutiveSuccess &&
            verificationChecks.length === 5 &&
            verificationChecks.every(check => check.passed);

        // Step 4: Save verification result in MongoDB
        incident.recoveryVerification = {
            success: allChecksPassed,
            totalChecks: 5,
            successfulChecks: verificationChecks.filter(
                check => check.passed
            ).length,
            consecutiveChecksPassed: allChecksPassed,
            checks: verificationChecks
        };

        incident.recoveryVerifiedAt = new Date();

        await incident.save();

        console.log(
            "[AOS] Agent 3: Verification saved to MongoDB."
        );

        // Step 5: Return verification report
        res.status(allChecksPassed ? 200 : 500).json({
            success: allChecksPassed,
            agent: "Recovery Verification Agent",

            message: allChecksPassed
                ? "Recovery successful. All five health checks passed."
                : "Recovery verification failed.",

            incidentId: incident._id,
            service: incident.service,

            recoveryResult,

            verification: {
                totalChecks: 5,
                successfulChecks: verificationChecks.filter(
                    check => check.passed
                ).length,
                consecutiveChecksPassed: allChecksPassed,
                checks: verificationChecks
            },

            successCriteria: {
                healthEndpoint: allChecksPassed
                    ? "5 consecutive HTTP 200 responses"
                    : "Not achieved",

                memoryUsage: "Requires monitoring below 80% for 30 minutes",

                anomalies: "Requires continued monitoring",

                humanApproval: true
            }
        });

    } catch (error) {

        console.log(
            "[AOS] Agent 3 Error:",
            error.message
        );

        res.status(500).json({
            success: false,
            agent: "Recovery Verification Agent",
            message: "Recovery verification failed.",
            error: error.message
        });
    }
}


module.exports = {
    requestRecovery,
    createRecoveryPlan
};
