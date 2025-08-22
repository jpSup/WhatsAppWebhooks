import { ChatMessage } from "./llm-service";

export interface EnhancedUserState {
  phoneNumber: string;
  whatsappId?: string;
  profileName?: string;
  name?: string;
  conversationStage: "new" | "awaiting_name" | "has_name" | "ai_conversation";
  joinedAt: string;
  lastMessageAt: string;
  messageCount: number;
  conversationHistory: ChatMessage[];
  preferences?: {
    language?: string;
    timezone?: string;
    interests?: string[];
  };
}

// Enhanced in-memory storage with conversation history
const enhancedUsers = new Map<string, EnhancedUserState>();

/**
 * Get or create enhanced user state with conversation history
 */
export function getEnhancedUserState(phoneNumber: string): EnhancedUserState {
  let user = enhancedUsers.get(phoneNumber);

  if (!user) {
    user = {
      phoneNumber,
      conversationStage: "new",
      joinedAt: new Date().toISOString(),
      lastMessageAt: new Date().toISOString(),
      messageCount: 0,
      conversationHistory: [],
    };
    enhancedUsers.set(phoneNumber, user);
    console.log("👤 New enhanced user created:", {
      phoneNumber,
      conversationStage: user.conversationStage,
      joinedAt: user.joinedAt,
    });
  }

  return user;
}

/**
 * Update user conversation stage and metadata
 */
export function updateEnhancedUserState(
  phoneNumber: string,
  updates: Partial<EnhancedUserState>
): EnhancedUserState {
  const user = getEnhancedUserState(phoneNumber);

  // Update user state
  Object.assign(user, updates, {
    lastMessageAt: new Date().toISOString(),
    messageCount: user.messageCount + 1,
  });

  enhancedUsers.set(phoneNumber, user);

  console.log("👤 Enhanced user updated:", {
    phoneNumber: user.phoneNumber,
    conversationStage: user.conversationStage,
    name: user.name,
    messageCount: user.messageCount,
    historyLength: user.conversationHistory.length,
  });

  return user;
}

/**
 * Add message to conversation history
 */
export function addToConversationHistory(
  phoneNumber: string,
  role: "user" | "assistant",
  content: string
): void {
  const user = getEnhancedUserState(phoneNumber);

  // Add message to history
  user.conversationHistory.push({
    role,
    content,
  });

  // Keep only last 20 messages to prevent memory bloat
  if (user.conversationHistory.length > 20) {
    user.conversationHistory = user.conversationHistory.slice(-20);
  }

  // Update timestamp
  user.lastMessageAt = new Date().toISOString();

  enhancedUsers.set(phoneNumber, user);

  console.log("💬 Added to conversation history:", {
    phoneNumber,
    role,
    contentLength: content.length,
    totalMessages: user.conversationHistory.length,
  });
}

/**
 * Set user name and advance conversation stage
 */
export function setEnhancedUserName(
  phoneNumber: string,
  name: string
): EnhancedUserState {
  const user = updateEnhancedUserState(phoneNumber, {
    name,
    conversationStage: "ai_conversation",
  });

  // Add system message about user name
  addToConversationHistory(
    phoneNumber,
    "assistant",
    `Nice to meet you, ${name}! How can I help you today?`
  );

  return user;
}

/**
 * Get conversation context for LLM
 */
export function getConversationContext(phoneNumber: string): {
  user: EnhancedUserState;
  recentHistory: ChatMessage[];
  contextSummary: string;
} {
  const user = getEnhancedUserState(phoneNumber);

  // Get recent conversation history (last 10 messages)
  const recentHistory = user.conversationHistory.slice(-10);

  // Build context summary
  let contextSummary = `User: ${user.name || "Unknown"}`;
  if (user.profileName && user.profileName !== user.name) {
    contextSummary += ` (WhatsApp: ${user.profileName})`;
  }
  contextSummary += `\nConversation stage: ${user.conversationStage}`;
  contextSummary += `\nMessage count: ${user.messageCount}`;
  contextSummary += `\nJoined: ${new Date(user.joinedAt).toLocaleDateString()}`;

  return {
    user,
    recentHistory,
    contextSummary,
  };
}

/**
 * Get enhanced user statistics
 */
export function getEnhancedUserStats() {
  const users = Array.from(enhancedUsers.values());

  return {
    totalUsers: users.length,
    newUsers: users.filter((u) => u.conversationStage === "new").length,
    awaitingName: users.filter((u) => u.conversationStage === "awaiting_name")
      .length,
    hasName: users.filter((u) => u.conversationStage === "has_name").length,
    aiConversation: users.filter(
      (u) => u.conversationStage === "ai_conversation"
    ).length,
    totalMessages: users.reduce((sum, u) => sum + u.messageCount, 0),
    totalConversationHistory: users.reduce(
      (sum, u) => sum + u.conversationHistory.length,
      0
    ),
    activeUsers: users.filter((u) => {
      const lastMessage = new Date(u.lastMessageAt);
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
      return lastMessage > hourAgo;
    }).length,
  };
}

/**
 * Clear old conversation history to save memory
 */
export function cleanupOldConversations(maxAgeHours: number = 24): number {
  const cutoffTime = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
  let cleanedCount = 0;

  for (const [phoneNumber, user] of enhancedUsers.entries()) {
    const lastMessage = new Date(user.lastMessageAt);

    if (lastMessage < cutoffTime) {
      // Clear conversation history but keep user profile
      user.conversationHistory = [];
      user.conversationStage = "new";
      cleanedCount++;
    }
  }

  console.log(`🧹 Cleaned up ${cleanedCount} old conversations`);
  return cleanedCount;
}
