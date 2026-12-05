
const express = require("express");

const router = express.Router();

const {
    requestRecovery,
    createRecoveryPlan
} = require("../controllers/recoverycontroller");

// Agent 2: Generate recovery plan
router.post("/plan", createRecoveryPlan);

// Existing recovery execution API
router.post("/", requestRecovery);

module.exports = router;
