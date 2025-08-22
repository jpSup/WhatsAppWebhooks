import crypto from "crypto";

/**
 * Verifies the webhook signature from WhatsApp
 * @param payload - The raw payload string
 * @param signature - The signature from the x-hub-signature-256 header
 * @param secret - The webhook secret
 * @returns boolean indicating if the signature is valid
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!signature || !secret) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const receivedSignature = signature.replace("sha256=", "");

  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature, "hex"),
    Buffer.from(receivedSignature, "hex")
  );
}

/**
 * Logs webhook data in a structured format
 * @param data - The webhook data to log
 * @param level - Log level (info, warn, error)
 */
export function logWebhookData(
  data: string | Record<string, unknown>,
  level: "info" | "warn" | "error" = "info"
): void {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    type: "webhook",
    data: typeof data === "string" ? data : JSON.stringify(data, null, 2),
  };

  switch (level) {
    case "error":
      console.error("🔴 WEBHOOK ERROR:", logEntry);
      break;
    case "warn":
      console.warn("🟡 WEBHOOK WARNING:", logEntry);
      break;
    default:
      console.log("🟢 WEBHOOK INFO:", logEntry);
  }
}

/**
 * Validates environment variables required for webhook operation
 * @returns object with validation results
 */
export function validateEnvironment() {
  const requiredVars = ["WHATSAPP_VERIFY_TOKEN"];
  const optionalVars = [
    "WHATSAPP_WEBHOOK_SECRET",
    "WHATSAPP_ACCESS_TOKEN",
    "WHATSAPP_PHONE_NUMBER_ID",
  ];

  const missing = requiredVars.filter((varName) => !process.env[varName]);
  const configured = [...requiredVars, ...optionalVars].filter(
    (varName) => !!process.env[varName]
  );

  return {
    isValid: missing.length === 0,
    missing,
    configured,
    hasWebhookSecret: !!process.env.WHATSAPP_WEBHOOK_SECRET,
    hasAccessToken: !!process.env.WHATSAPP_ACCESS_TOKEN,
  };
}

/**
 * Extracts phone number from WhatsApp ID
 * @param waId - WhatsApp ID (phone number)
 * @returns formatted phone number
 */
export function formatPhoneNumber(waId: string): string {
  // Remove any non-digit characters
  const cleaned = waId.replace(/\D/g, "");

  // Add country code if missing (assuming +1 for US/Canada)
  if (cleaned.length === 10) {
    return `+1${cleaned}`;
  } else if (cleaned.length === 11 && cleaned.startsWith("1")) {
    return `+${cleaned}`;
  }

  return `+${cleaned}`;
}

/**
 * Sanitizes text for logging and processing
 * @param text - Input text
 * @returns sanitized text
 */
export function sanitizeText(text: string): string {
  if (!text) return "";

  // Remove potentially harmful characters and limit length
  return text.replace(/[<>]/g, "").substring(0, 1000).trim();
}

/**
 * Creates a standardized response for webhook endpoints
 * @param success - Whether the operation was successful
 * @param message - Response message
 * @param data - Optional data to include
 * @returns standardized response object
 */
export function createWebhookResponse(
  success: boolean,
  message: string,
  data?: Record<string, unknown>
) {
  return {
    success,
    message,
    timestamp: new Date().toISOString(),
    ...(data && { data }),
  };
}
