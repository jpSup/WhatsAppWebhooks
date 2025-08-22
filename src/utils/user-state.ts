// Simple in-memory user state management
// In production, you'd use a database like Redis, MongoDB, or PostgreSQL

interface UserState {
  phoneNumber: string;
  name?: string;
  conversationStage:
    | "new"
    | "awaiting_name"
    | "has_name"
    | "active"
    | "ai_chat";
  joinedAt: string;
  lastMessageAt: string;
  messageCount: number;
}

// In-memory storage (will reset when server restarts)
const userStates = new Map<string, UserState>();

/**
 * Get user state by phone number
 */
export function getUserState(phoneNumber: string): UserState | null {
  return userStates.get(phoneNumber) || null;
}

/**
 * Create new user state
 */
export function createUserState(phoneNumber: string): UserState {
  const newUser: UserState = {
    phoneNumber,
    conversationStage: "new",
    joinedAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    messageCount: 0,
  };

  userStates.set(phoneNumber, newUser);
  console.log(`👤 New user created:`, newUser);
  return newUser;
}

/**
 * Update user state
 */
export function updateUserState(
  phoneNumber: string,
  updates: Partial<UserState>
): UserState {
  const existingState = userStates.get(phoneNumber);
  if (!existingState) {
    throw new Error(`User ${phoneNumber} not found`);
  }

  const updatedState: UserState = {
    ...existingState,
    ...updates,
    lastMessageAt: new Date().toISOString(),
    messageCount: existingState.messageCount + 1,
  };

  userStates.set(phoneNumber, updatedState);
  console.log(`👤 User updated:`, updatedState);
  return updatedState;
}

/**
 * Set user name and move to next stage
 */
export function setUserName(phoneNumber: string, name: string): UserState {
  return updateUserState(phoneNumber, {
    name: name.trim(),
    conversationStage: "has_name",
  });
}

/**
 * Move user to awaiting name stage
 */
export function setAwaitingName(phoneNumber: string): UserState {
  return updateUserState(phoneNumber, {
    conversationStage: "awaiting_name",
  });
}

/**
 * Get all users (for debugging)
 */
export function getAllUsers(): UserState[] {
  return Array.from(userStates.values());
}

/**
 * Get user statistics
 */
export function getUserStats() {
  const users = Array.from(userStates.values());
  return {
    totalUsers: users.length,
    newUsers: users.filter((u) => u.conversationStage === "new").length,
    awaitingName: users.filter((u) => u.conversationStage === "awaiting_name")
      .length,
    hasName: users.filter((u) => u.conversationStage === "has_name").length,
    active: users.filter((u) => u.conversationStage === "active").length,
  };
}
