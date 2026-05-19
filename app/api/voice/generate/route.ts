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

    // Use text-to-speech specific model
    const primaryModel = "gemini-3.1-flash-tts-preview";
    
    try {
      const response = await aiClient.models.generateContent({
        model: primaryModel,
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

      if (!response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data) {
         return NextResponse.json({ error: "Failed to generate audio data: Model returned no audio parts." }, { status: 500 });
      }

      const base64Audio = response.candidates[0].content.parts[0].inlineData.data;
      return NextResponse.json({ audio: base64Audio });
    } catch (primaryError: any) {
      console.warn("Primary TTS model failed:", primaryError.message);
      
      // Fallback attempt with a more general model
      try {
        const fallbackResponse = await aiClient.models.generateContent({
          model: "gemini-flash-latest",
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

        if (fallbackResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data) {
          return NextResponse.json({ audio: fallbackResponse.candidates[0].content.parts[0].inlineData.data });
        }
        throw primaryError;
      } catch (fallbackError: any) {
        throw primaryError; 
      }
    }
  } catch (error: any) {
    // Avoid circular structure in logging
    const errorInfo = {
      message: error.message,
      name: error.name,
      status: error.status,
      code: error.code,
    };
    console.error("Voice generation error:", errorInfo);
    
    if (error.message?.includes("denied access") || error.message?.includes("403")) {
      return NextResponse.json({ 
        error: "Access Denied: Your Gemini API project has been restricted or does not have permission to use the Voice Generation/TTS models. Please check your project settings in the Google Cloud Console or try a different API key." 
      }, { status: 403 });
    }
    
    return NextResponse.json({ error: error.message || "Failed to generate voice" }, { status: 500 });
  }
}
