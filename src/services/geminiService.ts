import { GoogleGenAI, Modality, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const geminiFlash = "gemini-3-flash-preview";
export const geminiPro = "gemini-3.1-pro-preview";
export const geminiFlashLite = "gemini-3.1-flash-lite-preview";
export const geminiImage = "gemini-3.1-flash-image-preview";

export async function generateLaptopInsights(workflow: string, budget: number) {
  const response = await ai.models.generateContent({
    model: geminiFlash,
    contents: `I am a ${workflow} looking for a laptop with a budget of ${budget} Indian Rupees (INR). Provide 3 specific laptop recommendations with specs and why they fit my workflow. Return the response in JSON format. Ensure the price field is in INR.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            price: { type: Type.NUMBER },
            specs: {
              type: Type.OBJECT,
              properties: {
                cpu: { type: Type.STRING },
                ram: { type: Type.STRING },
                gpu: { type: Type.STRING },
                display: { type: Type.STRING },
                storage: { type: Type.STRING }
              }
            },
            matchScore: { type: Type.NUMBER },
            verdict: { type: Type.STRING },
            advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
            risks: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["name", "price", "specs", "matchScore", "verdict", "advantages", "risks"]
        }
      }
    }
  });

  return JSON.parse(response.text);
}

export async function generateLaptopImage(prompt: string, aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" | "21:9" | "2:3" | "3:2" = "16:9") {
  const response = await ai.models.generateContent({
    model: geminiImage,
    contents: {
      parts: [
        {
          text: `A high-end, sleek, professional laptop: ${prompt}. Cinematic lighting, minimalist desk setup, high-tech aesthetic.`,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio,
        imageSize: "1K"
      }
    },
  });

  for (const part of response.candidates![0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}

export async function chatWithCurator(messages: { role: "user" | "model", content: string }[]) {
  const chat = ai.chats.create({
    model: geminiFlash,
    config: {
      systemInstruction: "You are the Silicon Curator, a high-end digital concierge for finding the perfect laptop. You are professional, insightful, and technical. You use Google Search to provide accurate, up-to-date information about laptop specs, benchmarks, and pricing. Always provide prices in Indian Rupees (INR) and use the ₹ symbol.",
      tools: [{ googleSearch: {} }]
    }
  });

  // Reconstruct history
  const history = messages.slice(0, -1).map(m => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }]
  }));

  const lastMessage = messages[messages.length - 1].content;
  const response = await chat.sendMessage({ message: lastMessage });
  return response.text;
}
