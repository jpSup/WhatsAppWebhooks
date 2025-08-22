// Simple AI integration for WhatsApp webhook
import {
  generateLLMResponse,
  getFallbackResponse,
  checkLLMHealth,
} from "./llm-service";

/**
 * Generate an AI response for WhatsApp messages
 * Falls back to simple responses if AI is unavailable
 */
export async function generateWhatsAppAIResponse(
  userMessage: string,
  userName?: string,
  conversationStage?: string
): Promise<string> {
  try {
    console.log(
      `🤖 Generating AI response for: "${userMessage.substring(0, 50)}..."`
    );

    // Check if LLM is available
    const health = await checkLLMHealth();

    if (!health.isRunning || !health.modelAvailable) {
      console.log("⚠️ LLM unavailable, using fallback response");
      return getFallbackResponse(userMessage);
    }

    // Build context-aware system prompt
    let systemPrompt = `You are a helpful WhatsApp assistant. Keep responses:
- Short and conversational (1-2 sentences max)
- Friendly and professional
- Clear and actionable
- Use emojis sparingly but appropriately`;

    if (userName) {
      systemPrompt += `\n- The user's name is ${userName}, use it naturally`;
    }

    if (conversationStage) {
      systemPrompt += `\n- This is a ${conversationStage} conversation`;
    }

    // Generate AI response
    const response = await generateLLMResponse(userMessage, [], {
      systemPrompt,
      temperature: 0.7,
      maxTokens: 100, // Keep responses short for WhatsApp
    });

    if (response.success && response.message) {
      console.log(
        `✅ AI response generated: "${response.message.substring(0, 50)}..."`
      );
      return response.message;
    } else {
      console.log(`❌ AI response failed: ${response.error}`);
      return getFallbackResponse(userMessage);
    }
  } catch (error) {
    console.log(`💥 AI Error: ${error}`);
    return getFallbackResponse(userMessage);
  }
}

/**
 * Check if a message looks like a name
 */
export function isLikelyName(message: string): boolean {
  const trimmed = message.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length < 50 &&
    /^[a-zA-Z\s]+$/.test(trimmed) &&
    !trimmed.toLowerCase().includes("hello") &&
    !trimmed.toLowerCase().includes("hi") &&
    !trimmed.toLowerCase().includes("help")
  );
}

/**
 * Extract name from user message
 */
export function extractName(message: string): string | null {
  const nameMatch =
    message.match(/(?:my name is|i'm|i am|call me)\s+([a-zA-Z\s]+)/i) ||
    message.match(/^([A-Z][a-zA-Z\s]{1,30})$/);

  if (nameMatch) {
    return nameMatch[1].trim();
  }

  // If the whole message looks like a name
  if (isLikelyName(message)) {
    return message.trim();
  }

  return null;
}
