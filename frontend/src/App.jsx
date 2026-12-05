
import { useCallback, useEffect, useState } from "react";
import "./App.css";

const BACKEND_URL = "http://localhost:5000";
const MONITORED_SERVICE_URL = "http://localhost:7000";

const navigation = [
    { id: "overview", label: "Overview", icon: "▦" },
    { id: "predictions", label: "Predictions", icon: "◈" },
    { id: "incidents", label: "Incidents", icon: "⚠" },
    { id: "operations", label: "AI Operations", icon: "✧" },
    { id: "history", label: "History", icon: "◷" }
];

function formatNumber(value, digits = 1) {
    if (value === null || value === undefined || value === "") {
        return "--";
    }

    const number = Number(value);
    return Number.isNaN(number) ? "--" : number.toFixed(digits);
}

function getStatus(value) {
    return String(value || "UNKNOWN").toUpperCase();
}

function getStatusClass(value) {
    const status = String(value || "").toLowerCase();

    if (status === "critical") return "critical";
    if (status === "warning" || status === "medium" || status === "high") {
        return "warning";
    }
    if (
        status === "healthy" ||
        status === "resolved" ||
        status === "low" ||
        status === "stable"
    ) {
        return "healthy";
    }

    return "neutral";
}

function displayContent(value) {
    if (value === null || value === undefined || value === "") {
        return "No information available.";
    }

    if (typeof value === "string") {
        return value;
    }

    return JSON.stringify(value, null, 2);
}

function App() {
    const [metrics, setMetrics] = useState(null);
    const [uptime, setUptime] = useState(null);
    const [incidents, setIncidents] = useState([]);
    const [incidentHistory, setIncidentHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [apiError, setApiError] = useState("");

    // Page navigation
    const [activePage, setActivePage] = useState("overview");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Recovery planning
    const [recoveryPlans, setRecoveryPlans] = useState({});
    const [planningIncident, setPlanningIncident] = useState(null);
    const [recoveryError, setRecoveryError] = useState({});

    // Recovery execution and verification
    const [recoveryResults, setRecoveryResults] = useState({});
    const [recoveryLoading, setRecoveryLoading] = useState({});
    const [recoveryExecutionError, setRecoveryExecutionError] = useState({});

    // Operations coordinator
    const [operationsResult, setOperationsResult] = useState(null);
    const [operationsLoading, setOperationsLoading] = useState(false);
    const [operationsError, setOperationsError] = useState("");

    const fetchDashboardData = useCallback(async (showLoader = false) => {
        if (showLoader) {
            setRefreshing(true);
        }

        try {
            const [
                metricsResponse,
                activeResponse,
                historyResponse,
                uptimeResponse
            ] = await Promise.all([
                fetch(`${BACKEND_URL}/api/monitor/status`),
                fetch(`${BACKEND_URL}/api/incidents/active`),
                fetch(`${BACKEND_URL}/api/incidents`),
                fetch(`${MONITORED_SERVICE_URL}/uptime`)
            ]);

            if (!metricsResponse.ok) {
                throw new Error("Unable to fetch monitoring data.");
            }

            const metricsData = await metricsResponse.json();
            const activeData = activeResponse.ok
                ? await activeResponse.json()
                : [];
            const historyData = historyResponse.ok
                ? await historyResponse.json()
                : [];
            const uptimeData = uptimeResponse.ok
                ? await uptimeResponse.json()
                : null;

            setMetrics(
                metricsData.metrics ||
                metricsData.data ||
                metricsData
            );

            setIncidents(
                Array.isArray(activeData)
                    ? activeData
                    : activeData.incidents || activeData.data || []
            );

            setIncidentHistory(
                Array.isArray(historyData)
                    ? historyData
                    : historyData.incidents || historyData.data || []
            );

            setUptime(uptimeData);
            setApiError("");
        } catch (error) {
            console.error("Dashboard Error:", error);
            setApiError(
                "Could not connect to the backend. Check whether all three servers are running."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();

        const interval = setInterval(() => {
            fetchDashboardData();
        }, 5000);

        return () => clearInterval(interval);
    }, [fetchDashboardData]);

    // Change page instead of scrolling down the dashboard.
    const navigateToPage = (page) => {
        setActivePage(page);
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // Recovery planning
    const generateRecoveryPlan = async (incidentId) => {
        setPlanningIncident(incidentId);

        setRecoveryError((previous) => ({
            ...previous,
            [incidentId]: ""
        }));

        try {
            const response = await fetch(`${BACKEND_URL}/api/recovery/plan`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ incidentId })
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(
                    result.message || "Could not generate recovery plan."
                );
            }

            setRecoveryPlans((previous) => ({
                ...previous,
                [incidentId]:
                    result.recoveryPlan ||
                    result.plan ||
                    result.result ||
                    result
            }));
        } catch (error) {
            setRecoveryError((previous) => ({
                ...previous,
                [incidentId]: error.message
            }));
        } finally {
            setPlanningIncident(null);
        }
    };

    // Recovery requires explicit user approval.
    const approveRecovery = async (incidentId) => {
        const approved = window.confirm(
            "Do you want to approve the recovery action?\n\nThe monitored demo service will be recovered and checked."
        );

        if (!approved) return;

        setRecoveryLoading((previous) => ({
            ...previous,
            [incidentId]: true
        }));

        setRecoveryExecutionError((previous) => ({
            ...previous,
            [incidentId]: ""
        }));

        try {
            const response = await fetch(`${BACKEND_URL}/api/recovery`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    incidentId,
                    action: "RESTART_SERVICE",
                    approved: true
                })
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(
                    result.message || "Recovery execution failed."
                );
            }

            setRecoveryResults((previous) => ({
                ...previous,
                [incidentId]: result
            }));

            await fetchDashboardData();
        } catch (error) {
            setRecoveryExecutionError((previous) => ({
                ...previous,
                [incidentId]: error.message
            }));
        } finally {
            setRecoveryLoading((previous) => ({
                ...previous,
                [incidentId]: false
            }));
        }
    };

    // Operations coordination
    const runOperationsCoordinator = async () => {
        setOperationsLoading(true);
        setOperationsError("");

        try {
            const activeIncident = incidents.find(
                (incident) => incident.status === "OPEN"
            );

            const incidentId = activeIncident
                ? activeIncident._id || activeIncident.id
                : null;

            const savedVerification =
                activeIncident?.recoveryVerification;

            const latestVerification = incidentId
                ? recoveryResults[incidentId]
                : null;

            const response = await fetch(
                `${BACKEND_URL}/api/operations/coordinate`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        recoveryPlan: incidentId
                            ? recoveryPlans[incidentId] ||
                              "No recovery plan generated yet"
                            : "No active incident",

                        recoveryVerification:
                            latestVerification ||
                            savedVerification ||
                            "No recovery verification result available yet"
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(
                    result.message || "Operations coordination failed."
                );
            }

            setOperationsResult(result.result || result);
        } catch (error) {
            setOperationsError(error.message);
        } finally {
            setOperationsLoading(false);
        }
    };

    const currentStatus = getStatus(
        metrics?.status || metrics?.serviceStatus
    );

    const predictions = metrics?.predictions;
    const predictionDetails = predictions?.predictions || {};

    const cpuUsage = Number(metrics?.cpuUsage || 0);
    const memoryUsage = Number(metrics?.memoryUsage || 0);

    const activeIncidentCount = incidents.filter(
        (incident) => incident.status === "OPEN"
    ).length;

    const criticalCount = incidents.filter(
        (incident) =>
            incident.status === "OPEN" &&
            String(incident.severity).toUpperCase() === "CRITICAL"
    ).length;

    const warningCount = incidents.filter(
        (incident) =>
            incident.status === "OPEN" &&
            String(incident.severity).toUpperCase() === "WARNING"
    ).length;

    const uptimeValue =
        uptime?.uptime ??
        uptime?.uptimeSeconds ??
        uptime?.seconds ??
        null;

    const uptimeText = uptimeValue !== null
        ? `${formatNumber(Number(uptimeValue) / 3600, 1)} hrs`
        : "--";

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-logo">S</div>
                <div className="loading-spinner"></div>
                <h2>SentinelOps</h2>
                <p>Connecting to monitoring services...</p>
            </div>
        );
    }

    return (
        <div className="app-layout">

            {mobileMenuOpen && (
                <div
                    className="mobile-overlay"
                    onClick={() => setMobileMenuOpen(false)}
                ></div>
            )}

            {/* SIDEBAR */}
            <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
                <div className="brand">
                    <div className="brand-icon">S</div>

                    <div>
                        <h2>SentinelOps</h2>
                        <span>AI OPERATIONS</span>
                    </div>

                    <button
                        className="close-sidebar"
                        onClick={() => setMobileMenuOpen(false)}
                    >
                        ×
                    </button>
                </div>

                <div className="sidebar-label">WORKSPACE</div>

                <nav className="sidebar-nav">
                    {navigation.map((item) => (
                        <button
                            key={item.id}
                            className={`nav-link ${
                                activePage === item.id ? "active" : ""
                            }`}
                            onClick={() => navigateToPage(item.id)}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            <span>{item.label}</span>
                            {activePage === item.id && (
                                <span className="active-indicator"></span>
                            )}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-status">
                        <span className="online-dot"></span>
                        <div>
                            <strong>Monitoring active</strong>
                            <small>Updates every 5 seconds</small>
                        </div>
                    </div>

                    <div className="sidebar-footer">
                        <span>SentinelOps AI</span>
                        <span>Version 1.0</span>
                    </div>
                </div>
            </aside>

            {/* MAIN AREA */}
            <main className="main-area">

                {/* TOP NAVBAR */}
                <header className="top-navbar">
                    <div className="navbar-left">
                        <button
                            className="menu-button"
                            onClick={() => setMobileMenuOpen(true)}
                        >
                            ☰
                        </button>

                        <div>
                            <div className="breadcrumb">
                                Workspace <span>/</span>{" "}
                                {navigation.find(
                                    (item) => item.id === activePage
                                )?.label}
                            </div>

                            <h1>
                                {navigation.find(
                                    (item) => item.id === activePage
                                )?.label}
                            </h1>
                        </div>
                    </div>

                    <div className="navbar-right">
                        <div className="live-indicator">
                            <span className="online-dot"></span>
                            LIVE MONITORING
                        </div>

                        <button
                            className="refresh-button"
                            onClick={() => fetchDashboardData(true)}
                            disabled={refreshing}
                        >
                            <span className={refreshing ? "spin-icon" : ""}>
                                ↻
                            </span>
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>
                </header>

                <div className="dashboard-content">

                    {apiError && (
                        <div className="error-banner">
                            <span>⚠</span>
                            <p>{apiError}</p>
                            <button onClick={() => fetchDashboardData(true)}>
                                Retry
                            </button>
                        </div>
                    )}

                    {/* OVERVIEW PAGE */}
                    {activePage === "overview" && (
                        <section className="page-content">
                            <div className="welcome-row">
                                <div>
                                    <p className="eyebrow">SYSTEM OVERVIEW</p>
                                    <h2>System at a glance</h2>
                                    <p className="section-description">
                                        Monitor service health, infrastructure
                                        metrics, and incidents in real time.
                                    </p>
                                </div>

                                <span className={`status-pill ${getStatusClass(currentStatus)}`}>
                                    <span className="status-dot"></span>
                                    {currentStatus}
                                </span>
                            </div>

                            <div className="stats-grid">
                                <div className="stat-card">
                                    <div className="stat-top">
                                        <span className="stat-icon purple">◈</span>
                                        <span className="stat-label">SERVICE STATUS</span>
                                    </div>
                                    <h3 className="stat-status">{currentStatus}</h3>
                                    <p className="stat-note">Current monitored service</p>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-top">
                                        <span className="stat-icon blue">▤</span>
                                        <span className="stat-label">CPU USAGE</span>
                                    </div>
                                    <h3>{formatNumber(metrics?.cpuUsage)}<small>%</small></h3>
                                    <div className="progress-track">
                                        <div
                                            className="progress-fill cpu-fill"
                                            style={{ width: `${Math.min(Math.max(cpuUsage, 0), 100)}%` }}
                                        ></div>
                                    </div>
                                    <p className="stat-note">Threshold: 85%</p>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-top">
                                        <span className="stat-icon cyan">▥</span>
                                        <span className="stat-label">MEMORY USAGE</span>
                                    </div>
                                    <h3>{formatNumber(metrics?.memoryUsage)}<small>%</small></h3>
                                    <div className="progress-track">
                                        <div
                                            className="progress-fill memory-fill"
                                            style={{ width: `${Math.min(Math.max(memoryUsage, 0), 100)}%` }}
                                        ></div>
                                    </div>
                                    <p className="stat-note">Threshold: 85%</p>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-top">
                                        <span className="stat-icon orange">◷</span>
                                        <span className="stat-label">RESPONSE TIME</span>
                                    </div>
                                    <h3>{formatNumber(metrics?.responseTime, 0)}<small> ms</small></h3>
                                    <p className="stat-note">Threshold: 1000 ms</p>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-top">
                                        <span className="stat-icon green">↗</span>
                                        <span className="stat-label">SERVICE UPTIME</span>
                                    </div>
                                    <h3>{uptimeText}</h3>
                                    <p className="stat-note">Reported by monitored service</p>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-top">
                                        <span className="stat-icon red">⚠</span>
                                        <span className="stat-label">ACTIVE INCIDENTS</span>
                                    </div>
                                    <h3>{activeIncidentCount}</h3>
                                    <p className="stat-note">
                                        {criticalCount} critical · {warningCount} warning
                                    </p>
                                </div>
                            </div>

                            <div className="overview-grid">
                                <div className="panel">
                                    <div className="panel-heading">
                                        <div>
                                            <p className="eyebrow">MONITORING</p>
                                            <h3>System health</h3>
                                        </div>
                                        <span className="panel-icon">⌁</span>
                                    </div>

                                    <div className="health-row">
                                        <div>
                                            <strong>CPU utilization</strong>
                                            <span>Current processor usage</span>
                                        </div>
                                        <strong>{formatNumber(metrics?.cpuUsage)}%</strong>
                                    </div>
                                    <div className="progress-track large">
                                        <div
                                            className="progress-fill cpu-fill"
                                            style={{ width: `${Math.min(Math.max(cpuUsage, 0), 100)}%` }}
                                        ></div>
                                    </div>

                                    <div className="health-row">
                                        <div>
                                            <strong>Memory utilization</strong>
                                            <span>Current system memory usage</span>
                                        </div>
                                        <strong>{formatNumber(metrics?.memoryUsage)}%</strong>
                                    </div>
                                    <div className="progress-track large">
                                        <div
                                            className="progress-fill memory-fill"
                                            style={{ width: `${Math.min(Math.max(memoryUsage, 0), 100)}%` }}
                                        ></div>
                                    </div>

                                    <div className="health-row">
                                        <div>
                                            <strong>Response time</strong>
                                            <span>Latest health-check response</span>
                                        </div>
                                        <strong>{formatNumber(metrics?.responseTime, 0)} ms</strong>
                                    </div>
                                </div>

                                <div className="panel">
                                    <div className="panel-heading">
                                        <div>
                                            <p className="eyebrow">QUICK SUMMARY</p>
                                            <h3>Incident overview</h3>
                                        </div>
                                        <span className="panel-icon">▣</span>
                                    </div>

                                    <div className="incident-summary-item">
                                        <span className="summary-marker critical-marker"></span>
                                        <span>Critical incidents</span>
                                        <strong>{criticalCount}</strong>
                                    </div>
                                    <div className="incident-summary-item">
                                        <span className="summary-marker warning-marker"></span>
                                        <span>Warning incidents</span>
                                        <strong>{warningCount}</strong>
                                    </div>
                                    <div className="incident-summary-item">
                                        <span className="summary-marker healthy-marker"></span>
                                        <span>Resolved incidents</span>
                                        <strong>
                                            {incidentHistory.filter(
                                                (item) => item.status === "RESOLVED"
                                            ).length}
                                        </strong>
                                    </div>

                                    <button
                                        className="text-action"
                                        onClick={() => navigateToPage("incidents")}
                                    >
                                        View incidents <span>→</span>
                                    </button>
                                </div>
                            </div>

                            {metrics?.anomalies?.length > 0 && (
                                <div className="panel anomaly-panel">
                                    <div className="panel-heading">
                                        <div>
                                            <p className="eyebrow">MONITOR ALERTS</p>
                                            <h3>Detected anomalies</h3>
                                        </div>
                                        <span className="status-pill warning">
                                            {metrics.anomalies.length} detected
                                        </span>
                                    </div>

                                    <ul className="anomaly-list">
                                        {metrics.anomalies.map((item, index) => (
                                            <li key={index}>{String(item)}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </section>
                    )}

                    {/* PREDICTIONS PAGE */}
                    {activePage === "predictions" && (
                        <section className="page-content">
                            <div className="section-heading">
                                <div>
                                    <p className="eyebrow">INTELLIGENT MONITORING</p>
                                    <h2>Predictive failure detection</h2>
                                    <p className="section-description">
                                        Identify rising metric trends and estimate
                                        possible threshold risks before failures occur.
                                    </p>
                                </div>

                                <span className={`status-pill ${getStatusClass(predictions?.riskLevel)}`}>
                                    {predictions?.riskLevel || "NO DATA"} RISK
                                </span>
                            </div>

                            <div className="panel prediction-panel">
                                <div className="prediction-top">
                                    <div>
                                        <span className="page-tag">PREDICTIVE ANALYSIS</span>
                                        <h3>Failure prediction results</h3>
                                        <p>
                                            {predictions?.analyzedSamples || 0} samples analyzed
                                        </p>
                                    </div>
                                    <div className="prediction-symbol">◈</div>
                                </div>

                                <div className="prediction-grid">
                                    {[
                                        { key: "cpu", label: "CPU prediction", value: predictionDetails.cpu },
                                        { key: "memory", label: "Memory prediction", value: predictionDetails.memory },
                                        { key: "responseTime", label: "Response prediction", value: predictionDetails.responseTime }
                                    ].map((item) => (
                                        <div className="prediction-card" key={item.key}>
                                            <span>{item.label}</span>
                                            <strong>
                                                {item.value?.predictedValue !== undefined
                                                    ? `${formatNumber(item.value.predictedValue)}${item.key === "responseTime" ? " ms" : "%"}`
                                                    : item.value?.status || "Waiting for data"}
                                            </strong>
                                            <span className={`mini-status ${getStatusClass(item.value?.status)}`}>
                                                {item.value?.status || "NO DATA"}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="prediction-warning-area">
                                    <h4>Prediction warnings</h4>

                                    {predictions?.warnings?.length > 0 ? (
                                        <ul>
                                            {predictions.warnings.map((warning, index) => (
                                                <li key={index}>{String(warning)}</li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p>No prediction warnings reported.</p>
                                    )}
                                </div>

                                <p className="prediction-footnote">
                                    Predictions are trend-based estimates, not guaranteed
                                    future outcomes. Continue monitoring for sudden changes.
                                </p>
                            </div>

                            <div className="panel prediction-current">
                                <div className="panel-heading">
                                    <div>
                                        <p className="eyebrow">CURRENT METRICS</p>
                                        <h3>Live infrastructure values</h3>
                                    </div>
                                </div>

                                <div className="current-metrics-grid">
                                    <div>
                                        <span>CPU usage</span>
                                        <strong>{formatNumber(metrics?.cpuUsage)}%</strong>
                                    </div>
                                    <div>
                                        <span>Memory usage</span>
                                        <strong>{formatNumber(metrics?.memoryUsage)}%</strong>
                                    </div>
                                    <div>
                                        <span>Response time</span>
                                        <strong>{formatNumber(metrics?.responseTime, 0)} ms</strong>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* INCIDENTS PAGE */}
                    {activePage === "incidents" && (
                        <section className="page-content">
                            <div className="section-heading">
                                <div>
                                    <p className="eyebrow">INCIDENT CENTER</p>
                                    <h2>Incident management</h2>
                                    <p className="section-description">
                                        Review diagnoses, create recovery plans,
                                        and approve recovery actions.
                                    </p>
                                </div>
                                <span className="count-label">
                                    {activeIncidentCount} active
                                </span>
                            </div>

                            <div className="incident-count-grid">
                                <div className="incident-count-card">
                                    <span>Active incidents</span>
                                    <strong>{activeIncidentCount}</strong>
                                </div>
                                <div className="incident-count-card">
                                    <span>Critical</span>
                                    <strong className="critical-text">{criticalCount}</strong>
                                </div>
                                <div className="incident-count-card">
                                    <span>Warnings</span>
                                    <strong className="warning-text">{warningCount}</strong>
                                </div>
                            </div>

                            {incidents.length === 0 ? (
                                <div className="panel empty-state">
                                    <div className="empty-icon">✓</div>
                                    <h3>No active incidents</h3>
                                    <p>Your monitored service has no active incidents.</p>
                                </div>
                            ) : (
                                <div className="incident-list">
                                    {incidents.map((incident) => {
                                        const incidentId = incident._id || incident.id;
                                        const rootCause = incident.rootCause || {};
                                        const diagnosis = incident.aiDiagnosis;

                                        const recommendedActions =
                                            rootCause.recommendedActions ||
                                            rootCause.actions ||
                                            [];

                                        const savedVerification =
                                            incident.recoveryVerification;

                                        return (
                                            <article className="panel incident-card" key={incidentId}>
                                                <div className="incident-card-top">
                                                    <div className="incident-title-area">
                                                        <div className={`incident-icon ${getStatusClass(incident.severity)}`}>
                                                            ⚠
                                                        </div>
                                                        <div>
                                                            <div className="incident-title-line">
                                                                <h3>{incident.service || "Monitored Service"}</h3>
                                                                <span className={`status-pill ${getStatusClass(incident.severity)}`}>
                                                                    {incident.severity || "UNKNOWN"}
                                                                </span>
                                                            </div>
                                                            <p>Incident ID: {incidentId}</p>
                                                        </div>
                                                    </div>

                                                    <span className={`status-pill ${getStatusClass(incident.status)}`}>
                                                        {incident.status || "UNKNOWN"}
                                                    </span>
                                                </div>

                                                <div className="incident-message">
                                                    {incident.message || "No incident description available."}
                                                </div>

                                                <div className="incident-details-grid">
                                                    <div className="detail-box">
                                                        <span className="detail-label">ROOT CAUSE</span>
                                                        <p>
                                                            {rootCause.likelyCause ||
                                                                rootCause.cause ||
                                                                "No root cause available."}
                                                        </p>
                                                    </div>
                                                    <div className="detail-box">
                                                        <span className="detail-label">CONFIDENCE</span>
                                                        <p>
                                                            {rootCause.confidence !== undefined
                                                                ? `${rootCause.confidence}%`
                                                                : "Not provided"}
                                                        </p>
                                                    </div>
                                                </div>

                                                {rootCause.evidence && (
                                                    <div className="incident-subsection">
                                                        <h4>Evidence</h4>
                                                        <p>{displayContent(rootCause.evidence)}</p>
                                                    </div>
                                                )}

                                                {recommendedActions.length > 0 && (
                                                    <div className="incident-subsection">
                                                        <h4>Recommended actions</h4>
                                                        <ul className="action-list">
                                                            {recommendedActions.map((action, index) => (
                                                                <li key={index}>
                                                                    {typeof action === "string"
                                                                        ? action
                                                                        : displayContent(action)}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}

                                                {diagnosis && (
                                                    <details className="ai-diagnosis">
                                                        <summary>View AI diagnosis</summary>
                                                        <pre>{displayContent(diagnosis)}</pre>
                                                    </details>
                                                )}

                                                <div className="incident-actions">
                                                    <button
                                                        className="button-primary"
                                                        onClick={() => generateRecoveryPlan(incidentId)}
                                                        disabled={planningIncident === incidentId}
                                                    >
                                                        {planningIncident === incidentId
                                                            ? "Generating plan..."
                                                            : "✧ Generate Recovery Plan"}
                                                    </button>

                                                    <button
                                                        className="button-success"
                                                        onClick={() => approveRecovery(incidentId)}
                                                        disabled={
                                                            recoveryLoading[incidentId] ||
                                                            incident.status === "RESOLVED"
                                                        }
                                                    >
                                                        {recoveryLoading[incidentId]
                                                            ? "Verifying recovery..."
                                                            : "✓ Approve & Recover"}
                                                    </button>
                                                </div>

                                                {recoveryError[incidentId] && (
                                                    <div className="inline-error">
                                                        {recoveryError[incidentId]}
                                                    </div>
                                                )}

                                                {recoveryExecutionError[incidentId] && (
                                                    <div className="inline-error">
                                                        {recoveryExecutionError[incidentId]}
                                                    </div>
                                                )}

                                                {recoveryPlans[incidentId] && (
                                                    <div className="result-box recovery-plan-box">
                                                        <div className="result-heading">
                                                            <span>RECOVERY PLANNING</span>
                                                            <h4>AI Recovery Plan</h4>
                                                        </div>
                                                        <pre>{displayContent(recoveryPlans[incidentId])}</pre>
                                                    </div>
                                                )}

                                                {(recoveryResults[incidentId] || savedVerification) && (
                                                    <div className="result-box verification-box">
                                                        <div className="result-heading">
                                                            <span>RECOVERY CHECK</span>
                                                            <h4>Recovery verification</h4>
                                                        </div>
                                                        <p className="verification-message">
                                                            {recoveryResults[incidentId]?.message ||
                                                                "Previously saved verification result"}
                                                        </p>
                                                        <pre>
                                                            {displayContent(
                                                                recoveryResults[incidentId]?.verification ||
                                                                savedVerification ||
                                                                recoveryResults[incidentId]
                                                            )}
                                                        </pre>
                                                    </div>
                                                )}
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    )}

                    {/* AI OPERATIONS PAGE */}
                    {activePage === "operations" && (
                        <section className="page-content">
                            <div className="section-heading">
                                <div>
                                    <p className="eyebrow">INTELLIGENT COORDINATION</p>
                                    <h2>AI Operations Coordinator</h2>
                                    <p className="section-description">
                                        Combines monitoring, diagnosis, recovery,
                                        verification, and prediction results into
                                        one operational assessment.
                                    </p>
                                </div>
                                <span className="page-tag">CONNECTED AI WORKFLOW</span>
                            </div>

                            <div className="panel operations-panel">
                                <div className="operations-intro">
                                    <div className="operations-logo">✧</div>
                                    <div>
                                        <h3>Autonomous Operations Intelligence</h3>
                                        <p>
                                            Review system information and generate
                                            a combined operational decision.
                                        </p>
                                    </div>
                                </div>

                                <div className="agent-flow">
                                    <div className="agent-flow-item">
                                        <span>01</span>
                                        <strong>Diagnosis</strong>
                                        <small>Incident analysis</small>
                                    </div>
                                    <div className="flow-arrow">→</div>
                                    <div className="agent-flow-item">
                                        <span>02</span>
                                        <strong>Planning</strong>
                                        <small>Recovery strategy</small>
                                    </div>
                                    <div className="flow-arrow">→</div>
                                    <div className="agent-flow-item">
                                        <span>03</span>
                                        <strong>Verification</strong>
                                        <small>Recovery checks</small>
                                    </div>
                                    <div className="flow-arrow">→</div>
                                    <div className="agent-flow-item">
                                        <span>04</span>
                                        <strong>Prediction</strong>
                                        <small>Future risk</small>
                                    </div>
                                </div>

                                <div className="coordinator-action">
                                    <div>
                                        <strong>Ready to coordinate operations?</strong>
                                        <p>
                                            Run the coordinator to receive a combined
                                            AI operational assessment.
                                        </p>
                                    </div>

                                    <button
                                        className="button-primary coordinator-button"
                                        onClick={runOperationsCoordinator}
                                        disabled={operationsLoading}
                                    >
                                        {operationsLoading
                                            ? "Analyzing..."
                                            : "✧ Run Operations Coordinator"}
                                    </button>
                                </div>

                                {operationsError && (
                                    <div className="inline-error">{operationsError}</div>
                                )}

                                {operationsResult && (
                                    <div className="result-box operations-result">
                                        <div className="result-heading">
                                            <span>COORDINATION RESULT</span>
                                            <h4>
                                                {operationsResult.agent ||
                                                    "Operations Coordinator"}
                                            </h4>
                                        </div>

                                        <pre>
                                            {displayContent(
                                                operationsResult.decision ||
                                                operationsResult
                                            )}
                                        </pre>

                                        {operationsResult.timestamp && (
                                            <p className="result-time">
                                                Generated:{" "}
                                                {new Date(
                                                    operationsResult.timestamp
                                                ).toLocaleString()}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="panel operations-summary">
                                <div className="panel-heading">
                                    <div>
                                        <p className="eyebrow">CURRENT SYSTEM CONTEXT</p>
                                        <h3>Information available for analysis</h3>
                                    </div>
                                </div>

                                <div className="current-metrics-grid">
                                    <div>
                                        <span>Service status</span>
                                        <strong>{currentStatus}</strong>
                                    </div>
                                    <div>
                                        <span>Active incidents</span>
                                        <strong>{activeIncidentCount}</strong>
                                    </div>
                                    <div>
                                        <span>Prediction risk</span>
                                        <strong>{predictions?.riskLevel || "NO DATA"}</strong>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* HISTORY PAGE */}
                    {activePage === "history" && (
                        <section className="page-content">
                            <div className="section-heading">
                                <div>
                                    <p className="eyebrow">SYSTEM RECORDS</p>
                                    <h2>Incident history</h2>
                                    <p className="section-description">
                                        Review previously detected and resolved incidents.
                                    </p>
                                </div>
                                <span className="count-label">
                                    {incidentHistory.length} records
                                </span>
                            </div>

                            <div className="panel history-panel">
                                {incidentHistory.length === 0 ? (
                                    <div className="empty-state compact-empty">
                                        <div className="empty-icon">◷</div>
                                        <h3>No incident history</h3>
                                        <p>Incident records will appear here.</p>
                                    </div>
                                ) : (
                                    <div className="table-wrapper">
                                        <table className="history-table">
                                            <thead>
                                                <tr>
                                                    <th>Service</th>
                                                    <th>Severity</th>
                                                    <th>Status</th>
                                                    <th>Message</th>
                                                    <th>Last detected</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {incidentHistory.map((incident, index) => (
                                                    <tr key={incident._id || incident.id || index}>
                                                        <td>
                                                            <strong>
                                                                {incident.service || "Service"}
                                                            </strong>
                                                        </td>
                                                        <td>
                                                            <span className={`table-badge ${getStatusClass(incident.severity)}`}>
                                                                {incident.severity || "--"}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`table-badge ${getStatusClass(incident.status)}`}>
                                                                {incident.status || "--"}
                                                            </span>
                                                        </td>
                                                        <td className="history-message">
                                                            {incident.message || "--"}
                                                        </td>
                                                        <td>
                                                            {incident.lastDetected
                                                                ? new Date(incident.lastDetected).toLocaleString()
                                                                : "--"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}

                    <footer className="dashboard-footer">
                        <div>
                            <span className="footer-brand">SentinelOps AI</span>
                            <span>Autonomous Operations System</span>
                        </div>
                        <p>Monitoring · Prediction · Recovery · Coordination</p>
                    </footer>
                </div>
            </main>
        </div>
    );
}

export default App;
