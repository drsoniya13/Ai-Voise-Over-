import { NextRequest, NextResponse } from "next/server";
import { generateScript } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { topic, language } = await req.json();
    const customKey = req.headers.get("x-gemini-api-key") || undefined;
    
    if (!topic) {
      return NextResponse.json({ error: "Topic is required" }, { status: 400 });
    }
    const script = await generateScript(topic, language || "Bengali", customKey);
    return NextResponse.json({ script });
  } catch (error: any) {
    console.error("Script generation error:", error);
    return NextResponse.json({ error: error.message || "Failed to generate script" }, { status: 500 });
  }
}
