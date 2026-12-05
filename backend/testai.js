
const { getAIDiagnosis } = require("./services/aidiagnosis");

async function testAI() {
    console.log("Testing SentinelOps AI...\n");

    const alert = `
Service: Demo Application
HTTP Status: 503
CPU Usage: 92%
Memory Usage: 88%
Response Time: 2500ms
Context: Application responding slowly and returning server errors.
`;

    const diagnosis = await getAIDiagnosis(alert);

    console.log("\n===== AI DIAGNOSIS =====\n");
    console.log(diagnosis);
}

testAI();
