import { NextResponse } from "next/server";
import { checkLLMHealth } from "../../../utils/llm-service";

export async function GET() {
  try {
    const healthCheck = await checkLLMHealth();

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      llm: healthCheck,
      recommendations: healthCheck.isRunning
        ? healthCheck.modelAvailable
          ? ["✅ LLM is ready for intelligent conversations!"]
          : [
              "⚠️ Run: ollama pull qwen2.5:7b",
              "⚠️ Then restart your WhatsApp bot",
            ]
        : [
            "❌ Start Ollama service",
            "❌ Run: ollama serve",
            "❌ Then pull a model: ollama pull qwen2.5:7b",
          ],
    });
  } catch (error) {
    return NextResponse.json(
      {
        timestamp: new Date().toISOString(),
        llm: {
          isRunning: false,
          modelAvailable: false,
          error: error instanceof Error ? error.message : "Health check failed",
        },
        recommendations: ["❌ Check if Ollama is installed and running"],
      },
      { status: 500 }
    );
  }
}
