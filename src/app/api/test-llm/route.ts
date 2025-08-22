import { NextResponse } from "next/server";
import {
  generateLLMResponse,
  checkLLMHealth,
} from "../../../utils/llm-service";

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Check LLM health first
    const health = await checkLLMHealth();

    if (!health.isRunning || !health.modelAvailable) {
      return NextResponse.json(
        {
          error: "LLM service unavailable",
          details: health.error,
          fallback:
            "AI assistant is currently offline, but I received your message!",
        },
        { status: 503 }
      );
    }

    // Generate AI response
    const response = await generateLLMResponse(message);

    return NextResponse.json({
      success: response.success,
      userMessage: message,
      aiResponse: response.message,
      error: response.error,
      tokensUsed: response.tokensUsed,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to process message",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Test endpoint to check if LLM is working
  const health = await checkLLMHealth();

  return NextResponse.json({
    llmHealth: health,
    testMessage:
      'Try sending a POST request with: { "message": "Hello, how are you?" }',
    endpoints: {
      test: "POST /api/test-llm",
      health: "GET /api/llm-health",
    },
  });
}
