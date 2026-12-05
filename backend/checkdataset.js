
require("dotenv").config();

async function checkIndex() {
    try {
        const response = await fetch(
            `https://api.prod.adaptionlabs.ai/api/v1/datasets/${process.env.ADAPTION_DATASET_ID}/retrieval-index`,
            {
                headers: {
                    "Authorization": `Bearer ${process.env.ADAPTION_API_KEY}`
                }
            }
        );

        const result = await response.json();

        console.log("Index Status:");
        console.log(JSON.stringify(result, null, 2));

    } catch (error) {
        console.log("Error:", error.message);
    }
}

checkIndex();
