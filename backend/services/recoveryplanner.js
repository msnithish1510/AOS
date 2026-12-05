
require("dotenv").config();

async function generateRecoveryPlan(incident) {
    try {
        const response = await fetch(
            "https://api.prod.adaptionlabs.ai/api/v1/responses",
            {
                method: "POST",

                headers: {
                    "Authorization": `Bearer ${process.env.ADAPTION_API_KEY}`,
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    model: "qwen3.5-397b",

                    instructions: `
You are SentinelOps AI Recovery Planning Agent.

Your job is to create a safe recovery plan
for the incident provided.

Return these sections:

1. Incident Summary
2. Recovery Objective
3. Prioritized Recovery Steps
4. Risk Assessment
5. Expected Recovery Result
6. Human Approval Requirement

Rules:
- Use only the supplied incident information.
- Never invent monitoring metrics.
- Recommend safe diagnostic steps first.
- Explain the risk of each recovery action.
- Never execute any action.
- Server restarts and other risky actions
  require human approval.
- Give clear and practical recommendations.
`,

                    input: JSON.stringify(incident),

                    tools: [
                        {
                            type: "file_search",
                            dataset_ids: [
                                process.env.ADAPTION_DATASET_ID
                            ],
                            search_mode: "hybrid"
                        }
                    ],

                    tool_choice: "auto",
                    max_output_tokens: 1200,
                    temperature: 0.2
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            console.log("Recovery AI Error:", result);
            throw new Error("Recovery planning failed");
        }

        return result.output_text;

    } catch (error) {
        console.log("Recovery Planner Error:", error.message);

        return "Recovery plan is currently unavailable.";
    }
}

module.exports = { generateRecoveryPlan };
