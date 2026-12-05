
const Incident = require("../models/incident");

const {
    coordinateOperations
} = require("../services/operationscoordinator");

const {
    getLatestMetrics
} = require("../services/monitor");


const runOperationsCoordinator = async (req, res) => {
    try {

        // Get latest monitoring metrics
        const metrics = getLatestMetrics();

        if (!metrics) {
            return res.status(503).json({
                success: false,
                message: "Monitoring data is not available yet."
            });
        }

        // Find the latest incident
        const incident = await Incident.findOne({
            status: "OPEN"
        }).sort({ lastDetected: -1 });

        // Agent 1: Incident Diagnosis
        const incidentDiagnosis = incident?.aiDiagnosis ||
            incident?.rootCause ||
            "No active incident";

        // Agent 2: Recovery Planning
        const recoveryPlan =
            req.body.recoveryPlan ||
            "No recovery plan provided";

        // Agent 3: Actual Recovery Verification from MongoDB
        let recoveryVerification =
            "No recovery verification available yet";

        if (incident?.recoveryVerification) {

            recoveryVerification = {
                agent: "Recovery Verification Agent",
                report: incident.recoveryVerification,
                verifiedAt: incident.recoveryVerifiedAt
            };

        }

        // Agent 4: Predictive Failure Detection
        const predictions = metrics.predictions ||
            "No prediction available";

        console.log(
            "[AOS] Agent 5: Coordinating all agent outputs..."
        );

        // Send all agent outputs to Agent 5
        const decision = await coordinateOperations({

            incidentDiagnosis,

            recoveryPlan,

            recoveryVerification,

            predictions,

            metrics

        });

        res.status(200).json({
            success: true,
            message: "Operations coordination completed",
            result: decision
        });

        console.log(
            "[AOS] Agent 5: Operations coordination completed."
        );

    } catch (error) {

        console.error(
            "Operations Controller Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Operations coordination failed",
            error: error.message
        });

    }
};


module.exports = {
    runOperationsCoordinator
};
