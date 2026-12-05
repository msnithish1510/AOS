
require("dotenv").config();

async function getAIDiagnosis(alert) {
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
You are SentinelOps AI, an expert server incident diagnosis assistant.

Analyze the current monitoring alert using the incident intelligence dataset.

IMPORTANT RULES:

1. Use the monitoring alert as the ONLY source
   for current incident metrics.

2. Never copy CPU, memory, response time,
   HTTP status or other numerical values
   from dataset examples.

3. Use the dataset only to understand similar
   incident patterns and diagnostic approaches.

4. Never invent missing metrics.

5. Clearly distinguish observed evidence
   from possible causes.

6. Return the following:

   - Severity: HEALTHY, WARNING or CRITICAL
   - Likely cause
   - Evidence from current monitoring metrics
   - Similar incident patterns from dataset
   - Recommended actions
   - Human approval requirement

7. Never recommend automatic restarts
   without human approval.

Be accurate, safe and concise.
`,


                    input: alert,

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
                    max_output_tokens: 1000,
                    temperature: 0.2
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            console.log("Adaption API Error:", result);
            throw new Error("AI diagnosis request failed");
        }

        return result.output_text;

    } catch (error) {
        console.log("AI Diagnosis Error:", error.message);
        return "AI diagnosis is currently unavailable.";
    }
}

module.exports = { getAIDiagnosis };
