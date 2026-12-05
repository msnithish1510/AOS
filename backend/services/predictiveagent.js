
const CPU_LIMIT = 85;
const MEMORY_LIMIT = 85;
const RESPONSE_LIMIT = 1000;

// Predict future metric values using recent trends
function predictMetric(history, metricName, threshold) {

    if (history.length < 5) {
        return {
            status: "COLLECTING_DATA",
            message: "Waiting for more monitoring data."
        };
    }

    const values = history
        .slice(-5)
        .map(item => Number(item[metricName]))
        .filter(value => Number.isFinite(value));

    if (values.length < 5) {
        return {
            status: "COLLECTING_DATA",
            message: "Insufficient monitoring data."
        };
    }

    const firstValue = values[0];
    const lastValue = values[4];

    const change = (lastValue - firstValue) / 4;

    // Check whether the metric is increasing
    if (change <= 0) {
        return {
            status: "STABLE",
            currentValue: lastValue,
            threshold,
            message: "No increasing trend detected."
        };
    }

    // Estimate future value after 60 seconds
    // Monitoring interval is 5 seconds
    const predictedValue = Number(
        (lastValue + change * 12).toFixed(2)
    );

    const timeToThreshold = Number(
        ((threshold - lastValue) / change * 5).toFixed(1)
    );

    if (lastValue >= threshold) {
        return {
            status: "CRITICAL",
            currentValue: lastValue,
            threshold,
            message: "Metric has already reached its threshold."
        };
    }

    if (predictedValue >= threshold) {
        return {
            status: "HIGH_RISK",
            currentValue: lastValue,
            predictedValue,
            threshold,
            estimatedTimeToThreshold: timeToThreshold,
            message: "Metric may reach its critical threshold within 60 seconds."
        };
    }

    if (change > 0) {
        return {
            status: "RISING",
            currentValue: lastValue,
            predictedValue,
            threshold,
            message: "Metric is increasing. Continue monitoring."
        };
    }

    return {
        status: "STABLE",
        currentValue: lastValue,
        threshold,
        message: "Metric is stable."
    };
}


// Agent 4: Predictive Failure Detection
function predictFailures(history) {

    const cpuPrediction = predictMetric(
        history,
        "cpuUsage",
        CPU_LIMIT
    );

    const memoryPrediction = predictMetric(
        history,
        "memoryUsage",
        MEMORY_LIMIT
    );

    const responsePrediction = predictMetric(
        history,
        "responseTime",
        RESPONSE_LIMIT
    );

    const warnings = [];

    if (
        cpuPrediction.status === "HIGH_RISK" ||
        cpuPrediction.status === "CRITICAL"
    ) {
        warnings.push("CPU usage may cause a service performance issue.");
    }

    if (
        memoryPrediction.status === "HIGH_RISK" ||
        memoryPrediction.status === "CRITICAL"
    ) {
        warnings.push("Memory usage may reach its critical threshold.");
    }

    if (
        responsePrediction.status === "HIGH_RISK" ||
        responsePrediction.status === "CRITICAL"
    ) {
        warnings.push("Application response time may become critical.");
    }

    let riskLevel = "LOW";

    if (warnings.length > 0) {
        riskLevel = "HIGH";
    } else if (
        cpuPrediction.status === "RISING" ||
        memoryPrediction.status === "RISING" ||
        responsePrediction.status === "RISING"
    ) {
        riskLevel = "MEDIUM";
    }

    return {
        agent: "Predictive Failure Detection Agent",
        riskLevel,
        predictions: {
            cpu: cpuPrediction,
            memory: memoryPrediction,
            responseTime: responsePrediction
        },
        warnings,
        analyzedSamples: Math.min(history.length, 5),
        timestamp: new Date()
    };
}

module.exports = {
    predictFailures
};
