
const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema({
    service: {
        type: String,
        required: true
    },

    severity: {
        type: String,
        enum: ["WARNING", "CRITICAL"],
        required: true
    },

    message: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["OPEN", "RESOLVED"],
        default: "OPEN"
    },

    recoveryVerification: {
    type: mongoose.Schema.Types.Mixed,
    default: null
},

recoveryVerifiedAt: {
    type: Date,
    default: null
},

    firstDetected: {
        type: Date,
        default: Date.now
    },

    lastDetected: {
        type: Date,
        default: Date.now
    },

    resolvedAt: {
        type: Date,
        default: null
    },

    latestMetrics: {
        type: mongoose.Schema.Types.Mixed
    },

    // Existing rule-based diagnosis
    rootCause: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },

    // New Adaption AI diagnosis
    aiDiagnosis: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },

    aiAnalyzedMetrics: {
    type: mongoose.Schema.Types.Mixed,
    default: null
},

    aiAnalyzedAt: {
        type: Date,
        default: null
    }

});

module.exports = mongoose.model("Incident", incidentSchema);
