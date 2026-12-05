
const os = require("os");

// Monitored application URL
const SERVICE_URL = "http://127.0.0.1:7000/health";

// Monitoring interval
const INTERVAL = 5000;

// Import incident tracking service
const { recordIncident } = require("./incidentservice");

// Agent 4: Import Predictive Agent
const {
    predictFailures
} = require("./predictiveagent");

// Anomaly thresholds
const CPU_LIMIT = 85;
const MEMORY_LIMIT = 85;
const RESPONSE_LIMIT = 1000;

// Store monitoring results
let metricsHistory = [];
let latestMetrics = null;

// CPU calculation
let previousCpu = null;

function getCpuStats() {
    const cpus = os.cpus();

    let idle = 0;
    let total = 0;

    cpus.forEach((cpu) => {
        for (let type in cpu.times) {
            total += cpu.times[type];
        }

        idle += cpu.times.idle;
    });

    return { idle, total };
}

function calculateCpuUsage() {
    const currentCpu = getCpuStats();

    if (previousCpu === null) {
        previousCpu = currentCpu;
        return 0;
    }

    const idleDifference =
        currentCpu.idle - previousCpu.idle;

    const totalDifference =
        currentCpu.total - previousCpu.total;

    previousCpu = currentCpu;

    if (totalDifference === 0) {
        return 0;
    }

    const usage =
        100 * (1 - idleDifference / totalDifference);

    return Number(usage.toFixed(2));
}

// Check application and collect metrics
async function collectMetrics() {

    const startTime = Date.now();

    let serviceStatus = "HEALTHY";
    let responseTime = null;
    let errorMessage = null;

    try {
        const response = await fetch(SERVICE_URL, {
            signal: AbortSignal.timeout(3000)
        });

        responseTime = Date.now() - startTime;

        if (!response.ok) {
            serviceStatus = "CRITICAL";

            errorMessage =
                `Health check returned HTTP ${response.status}`;
        }

    } catch (error) {

        serviceStatus = "CRITICAL";

        errorMessage =
            error.cause?.message || error.message;

        console.log(
            "Monitoring connection error:",
            error
        );
    }

    // Collect CPU usage
    const cpuUsage = calculateCpuUsage();

    // Collect system memory usage
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();

    const memoryUsage = Number(
        (
            ((totalMemory - freeMemory) / totalMemory) * 100
        ).toFixed(2)
    );

    // Detect abnormal conditions
    const anomalies = [];

    if (serviceStatus === "CRITICAL") {
        anomalies.push(
            "Application health check failed"
        );
    }

    if (
        responseTime !== null &&
        responseTime > RESPONSE_LIMIT
    ) {
        anomalies.push(
            "High application response time"
        );
    }

    if (cpuUsage > CPU_LIMIT) {
        anomalies.push(
            "High system CPU usage"
        );
    }

    if (memoryUsage > MEMORY_LIMIT) {
        anomalies.push(
            "High system memory usage"
        );
    }

    let status = serviceStatus;

    if (status !== "CRITICAL" && anomalies.length > 0) {
        status = "WARNING";
    }

    // Create monitoring record
    const metrics = {
        service: "Demo Application",
        timestamp: new Date(),
        status,
        serviceStatus,
        responseTime,
        cpuUsage,
        memoryUsage,
        anomalies,
        errorMessage
    };

    // ======================================
    // AGENT 4: PREDICTIVE FAILURE DETECTION
    // ======================================

    // Use previous four records and current record
    const predictionHistory = [
        ...metricsHistory.slice(-4),
        metrics
    ];

    // Generate predictions
    metrics.predictions = predictFailures(
        predictionHistory
    );

    console.log(
        "[AOS] Agent 4 Risk Level:",
        metrics.predictions.riskLevel
    );

    // Store latest metrics
    latestMetrics = metrics;

    // Save or update incident in MongoDB
    await recordIncident(metrics);

    // Add current metrics to history
    metricsHistory.unshift(metrics);

    // Keep only the latest 100 records
    if (metricsHistory.length > 100) {
        metricsHistory.pop();
    }

    console.log(
        `[AOS] ${status} | Response: ${responseTime}ms | CPU: ${cpuUsage}% | Memory: ${memoryUsage}%`
    );

    return metrics;
}

// Start automatic monitoring
function startMonitoring() {

    console.log("AOS Monitoring Engine Started");

    collectMetrics();

    setInterval(() => {
        collectMetrics();
    }, INTERVAL);
}

// Return latest monitoring data
function getLatestMetrics() {
    return latestMetrics;
}

// Return monitoring history
function getMetricsHistory() {
    return metricsHistory;
}

module.exports = {
    startMonitoring,
    collectMetrics,
    getLatestMetrics,
    getMetricsHistory
};
