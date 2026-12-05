
async function coordinateOperations(operationData) {
    try {
        const API_KEY = process.env.ADAPTION_API_KEY;
        const DATASET_ID = process.env.ADAPTION_DATASET_ID;

        if (!API_KEY || !DATASET_ID) {
            throw new Error("Adaption configuration is missing");
        }

        const prompt = `
You are Agent 5, the Operations Coordinator
of SentinelOps AI.

Your job is to coordinate the outputs of four agents.

AGENT 1 - Incident Diagnosis:
${JSON.stringify(operationData.incidentDiagnosis || "No active incident")}

AGENT 2 - Recovery Planning:
${JSON.stringify(operationData.recoveryPlan || "No recovery plan available")}

AGENT 3 - Recovery Verification:
${JSON.stringify(operationData.recoveryVerification || "No recovery verification available")}

AGENT 4 - Predictive Failure Detection:
${JSON.stringify(operationData.predictions || "No prediction available")}

CURRENT SYSTEM METRICS:
${JSON.stringify(operationData.metrics || {})}

Analyze all available information and produce:

1. Overall operational status
2. Combined risk assessment
3. Most important findings
4. Recommended next action
5. Which agent's output influenced the decision
6. Whether human approval is required

RULES:
- Use only the information provided.
- Never invent monitoring values.
- Do not claim that recovery succeeded without verification.
- If information is missing, mention it.
- Never execute recovery actions.
- Human approval is mandatory for recovery execution.
- If the system is healthy, recommend continued monitoring.
- Clearly distinguish current problems from predicted risks.

Write the response in simple, structured language.
`;

        const response = await fetch(
            "https://api.prod.adaptionlabs.ai/api/v1/responses",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "qwen3.5-397b",
                    instructions: "You are a safe operations coordination AI agent.",
                    input: prompt,
                    tools: [
    {
        type: "file_search",
        dataset_ids: [DATASET_ID],
        search_mode: "hybrid"
    }
],
                    tool_choice: "auto",
                    max_output_tokens: 1500,
                    temperature: 0.2
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error?.message || "Adaption API request failed"
            );
        }

        return {
            agent: "Operations Coordinator",
            decision: result.output_text ||
                "Unable to generate an operational decision.",
            timestamp: new Date()
        };

    } catch (error) {
        console.error("Operations Coordinator Error:", error);

        throw error;
    }
}

module.exports = { coordinateOperations };
