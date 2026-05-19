import { GoogleGenAI } from "@google/genai";

export function getAi(apiKey?: string) {
  const key = apiKey || process.env.GEMINI_API_KEY;
  
  if (!key || key === 'dummy_key') {
    if (typeof window === 'undefined') {
      console.warn("GEMINI_API_KEY is not set or invalid.");
    }
  }

  return new GoogleGenAI({
    apiKey: key || 'dummy_key',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

export async function generateScript(topic: string, language: string, apiKey?: string) {
  const client = getAi(apiKey);
  const prompt = `Act as a professional scriptwriter and voiceover director. 
  Generate a natural sounding voiceover script in ${language} about the following topic: "${topic}". 
  
  IMPORTANT GUIDELINES:
  - If the language is Bengali (Bangla), ensure the dialect is standard and sounds like a native Bangladeshi speaker from a news or professional documentary background.
  - The script should have a clear beginning, middle, and end.
  - Use expressive words to make the voice "lively".
  - Do NOT include any stage directions like [Music starts] or [Voice tone: happy]. 
  - ONLY return the spoken text in the requested language.
  
  Topic: ${topic}`;

  const response = await client.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  });

  return response.text;
}
