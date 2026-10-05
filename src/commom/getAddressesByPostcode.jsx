export const getAddressesByPostcode = async (postcode) => {
    const API_KEY = import.meta.env.VITE_GROQ_API_KEY;

    try {
        const response = await fetch(
            `https://api.groq.com/openai/v1/chat/completions`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${API_KEY}`,
                },
                body: JSON.stringify({
                    model: "openai/gpt-oss-120b",
                    messages: [
                        {
                            role: "system",
                            content: `You generate plausible UK addresses for a given postcode. Respond ONLY with a JSON array, no markdown, no preamble. Each item: { "line1": "", "line2": "", "line3": "", "buildingNumber": "", "city": "", "postcode": "" }`,
                        },
                        {
                            role: "user",
                            content: `Postcode: ${postcode}`,
                        },
                    ],
                    temperature: 0.2,
                }),
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return {
                success: false,
                addresses: [],
                message: data?.error?.message || "Error fetching address details.",
            };
        }

        const raw = data?.choices?.[0]?.message?.content?.trim();
        let parsed = [];
        try {
            parsed = JSON.parse(raw);
        } catch {
            return {
                success: false,
                addresses: [],
                message: "Could not parse address response.",
            };
        }

        if (!Array.isArray(parsed) || parsed.length === 0) {
            return {
                success: false,
                addresses: [],
                message: "No addresses found for this postcode.",
            };
        }

        const addresses = parsed.map((item) => {
            const formatted = [item.line1, item.line2, item.line3, item.city]
                .filter(Boolean)
                .join(", ");
            return {
                address: formatted,
                line1: item.line1,
                line2: item.line2,
                line3: item.line3,
                buildingNumber: item.buildingNumber,
                city: item.city,
                postcode: item.postcode || postcode,
            };
        });

        return { success: true, addresses, message: "" };
    } catch (error) {
        console.error("Address lookup error:", error);
        return {
            success: false,
            addresses: [],
            message: "Error fetching postcode details.",
        };
    }
};