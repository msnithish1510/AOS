
function analyzeRootCause(metrics) {

    let possibleCauses = [];
    let evidence = [];
    let recommendedActions = [];

    // Check application health
    if (metrics.serviceStatus === "CRITICAL") {

        possibleCauses.push("Application Health Check Failure");

        evidence.push(
            "Application health check failed."
        );

        recommendedActions.push(
            "Inspect application logs and health endpoint."
        );
    }

    // Check CPU
    if (metrics.cpuUsage > 85) {

        possibleCauses.push("High CPU Utilization");

        evidence.push(
            `CPU usage is ${metrics.cpuUsage}%, above 85%.`
        );

        recommendedActions.push(
            "Identify processes consuming high CPU."
        );
    }

    // Check memory
    if (metrics.memoryUsage > 85) {

        possibleCauses.push("High Memory Utilization");

        evidence.push(
            `Memory usage is ${metrics.memoryUsage}%, above 85%.`
        );

        recommendedActions.push(
            "Inspect memory usage and possible memory leaks."
        );
    }

    // Check response time
    if (
        metrics.responseTime !== null &&
        metrics.responseTime > 1000
    ) {

        possibleCauses.push("Slow Application Response");

        evidence.push(
            `Response time is ${metrics.responseTime} ms, above 1000 ms.`
        );

        recommendedActions.push(
            "Inspect slow API requests and database queries."
        );
    }

    // Handle unknown issues
    if (possibleCauses.length === 0) {

        possibleCauses.push("Unknown Issue");

        evidence.push(
            "No configured threshold explains this condition."
        );

        recommendedActions.push(
            "Inspect application logs and continue monitoring."
        );
    }

    // Determine confidence
    let confidence = "LOW";

    if (evidence.length >= 2) {
        confidence = "HIGH";
    } else if (evidence.length === 1) {
        confidence = "MEDIUM";
    }

    return {

        likelyCause: possibleCauses.join(", "),

        possibleCauses,

        explanation:
            "Root cause analysis based on monitored system metrics.",

        evidence,

        recommendedActions,

        confidence,

        requiresApproval: true,

        analyzedAt: new Date()
    };
}

module.exports = { analyzeRootCause };
