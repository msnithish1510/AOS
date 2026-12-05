
const express = require("express");

const router = express.Router();

const {
    runOperationsCoordinator
} = require("../controllers/operationscontroller");

// Agent 5 API endpoint
router.post(
    "/coordinate",
    runOperationsCoordinator
);

module.exports = router;
