// Ollama LLM Service for WhatsApp Bot

export interface LLMConfig {
  model: string;
  temperature: number;
  top_p: number;
  top_k: number;
  maxTokens: number;
  systemPrompt: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMResponse {
  success: boolean;
  message?: string;
  error?: string;
  tokensUsed?: number;
}

const DEFAULT_CONFIG: LLMConfig = {
  model: "gemma4:latest",
  temperature: 1.0,
  top_p: 0.95,
  top_k: 64,
  maxTokens: 150, // Keep responses concise for WhatsApp
  systemPrompt: `You are a helpful WhatsApp assistant. Keep responses:
- Short and conversational (1-3 sentences)
- Friendly and professional
- Clear and actionable
- Use emojis sparingly but appropriately
- If asked about your identity, say you're an AI assistant helping via WhatsApp`,
};

/**
 * Send a message to Ollama and get AI response
 */
export async function generateLLMResponse(
  userMessage: string,
  conversationHistory: ChatMessage[] = [],
  config: Partial<LLMConfig> = {},
): Promise<LLMResponse> {
  try {
    const llmConfig = { ...DEFAULT_CONFIG, ...config };

    // Build conversation context
    const messages: ChatMessage[] = [
      { role: "system", content: llmConfig.systemPrompt },
      ...conversationHistory.slice(-6), // Keep last 6 messages for context
      { role: "user", content: userMessage },
    ];

    console.log("🤖 Sending to LLM:", {
      model: llmConfig.model,
      messageCount: messages.length,
      userMessage: userMessage.substring(0, 100) + "...",
    });

    const response = await fetch("http://localhost:11434/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: llmConfig.model,
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        stream: false,
        options: {
          temperature: llmConfig.temperature,
          num_predict: llmConfig.maxTokens,
        },
      }),
    });

    if (!response.ok) {
      console.error("❌ LLM API Error:", response.status, response.statusText);
      return {
        success: false,
        error: `LLM API Error: ${response.status} ${response.statusText}`,
      };
    }

    const data = await response.json();

    if (!data.message?.content) {
      console.error("❌ Invalid LLM response:", data);
      return {
        success: false,
        error: "Invalid response from LLM",
      };
    }

    const aiMessage = data.message.content.trim();

    console.log("✅ LLM Response:", {
      length: aiMessage.length,
      preview: aiMessage.substring(0, 100) + "...",
    });

    return {
      success: true,
      message: aiMessage,
      tokensUsed: data.eval_count || 0,
    };
  } catch (error) {
    console.error("💥 LLM Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown LLM error",
    };
  }
}

/**
 * Generate a contextual response based on user profile and message
 */
export async function generateContextualResponse(
  userMessage: string,
  userName?: string,
  conversationStage?: string,
  conversationHistory: ChatMessage[] = [],
): Promise<LLMResponse> {
  // Build enhanced system prompt with context
  let contextPrompt = DEFAULT_CONFIG.systemPrompt;

  if (userName) {
    contextPrompt += `\n- The user's name is ${userName}, use it naturally in conversation`;
  }

  if (conversationStage) {
    contextPrompt += `\n- Conversation stage: ${conversationStage}`;
  }

  return generateLLMResponse(userMessage, conversationHistory, {
    systemPrompt: contextPrompt,
  });
}

/**
 * Check if Ollama is running and model is available
 */
export async function checkLLMHealth(): Promise<{
  isRunning: boolean;
  modelAvailable: boolean;
  error?: string;
}> {
  try {
    // Check if Ollama is running
    const healthResponse = await fetch("http://localhost:11434/api/tags", {
      method: "GET",
    });

    if (!healthResponse.ok) {
      return {
        isRunning: false,
        modelAvailable: false,
        error: "Ollama service not running",
      };
    }

    const data = await healthResponse.json();
    const models = data.models || [];
    const hasQwen = models.some(
      (model: any) =>
        model.name?.includes("qwen2.5:7b") || model.name?.includes("qwen2.5"),
    );

    return {
      isRunning: true,
      modelAvailable: hasQwen,
      error: !hasQwen ? "qwen2.5:7b model not found" : undefined,
    };
  } catch (error) {
    return {
      isRunning: false,
      modelAvailable: false,
      error: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

/**
 * Fallback response when LLM is unavailable
 */
export function getFallbackResponse(userMessage: string): string {
  const lowerMessage = userMessage.toLowerCase();

  if (lowerMessage.includes("hello") || lowerMessage.includes("hi")) {
    return "Hello! 👋 I'm here to help you. How can I assist you today?";
  }

  if (lowerMessage.includes("help")) {
    return "I'm here to help! 🤝 Feel free to ask me anything or let me know what you need assistance with.";
  }

  if (lowerMessage.includes("thank")) {
    return "You're welcome! 😊 Is there anything else I can help you with?";
  }

  return "I understand you're trying to reach out! 💬 My AI assistant is currently unavailable, but I've received your message and will get back to you soon.";
}
