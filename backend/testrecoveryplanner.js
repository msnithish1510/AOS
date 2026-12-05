
const {
    generateRecoveryPlan
} = require("./services/recoveryplanner");

async function testRecoveryPlanner() {

    console.log("Testing Recovery Planning Agent...\n");

    const incident = {
        service: "Demo Application",
        severity: "CRITICAL",
        message: "Application health check failed",

        latestMetrics: {
            responseTime: 3,
            cpuUsage: 25,
            memoryUsage: 79,
            serviceStatus: "CRITICAL"
        },

        rootCause: {
            likelyCause: "Application Health Check Failure",
            recommendedActions: [
                "Inspect application logs and health endpoint."
            ],
            requiresApproval: true
        }
    };

    const plan = await generateRecoveryPlan(incident);

    console.log("\n===== RECOVERY PLAN =====\n");
    console.log(plan);
}

testRecoveryPlanner();
