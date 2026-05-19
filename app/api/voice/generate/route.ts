import { NextRequest, NextResponse } from "next/server";
import { getAi } from "@/lib/gemini";
import { Modality } from "@google/genai";

export async function POST(req: NextRequest) {
  try {
    const { text, language, gender, tone, speaker } = await req.json();
    const customKey = req.headers.get("x-gemini-api-key") || undefined;
    const aiClient = getAi(customKey);

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    // Map user preferences to Gemini TTS config
    // Standard voices: 'Puck' (M), 'Charon' (M), 'Kore' (F), 'Fenrir' (M), 'Zephyr' (F)
    let voiceName = gender === 'female' ? 'Kore' : 'Puck';
    
    // We can also try to influence the tone by adding it to the prompt
    let instructions = `Please speak the following text in ${language}. 
    The speaker should have a ${gender} voice and use a ${tone} tone.`;

    if (speaker) {
      instructions += ` The speaker's persona is "${speaker}".`;
    }

    if (language === 'Bangla') {
      instructions += ` Use a standard Bangladeshi accent, sounding as realistic and human-like as possible, similar to a professional radio host or storyteller from Bangladesh.`;
    } else if (language === 'Hindi') {
      instructions += ` Use a standard Indian Hindi accent, sounding natural, clear, and human-like.`;
    } else if (language === 'English') {
      instructions += ` Use a natural and professional English accent.`;
    }
    
    const prompt = `${instructions}\n\nText: ${text}`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
       // Fallback if TTS fails for some reason
       return NextResponse.json({ error: "Failed to generate audio data" }, { status: 500 });
    }

    return NextResponse.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Voice generation error:", error);
    return NextResponse.json({ error: error.message || "Failed to generate voice" }, { status: 500 });
  }
}
