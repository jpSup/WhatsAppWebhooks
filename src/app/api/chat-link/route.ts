import { NextResponse } from "next/server";
import { getUserStats } from "web/utils/user-state";

export async function GET() {
  // You'll need to replace this with your actual WhatsApp Business phone number
  // Format: country code + phone number (no + or spaces)
  // Example: for +1-555-123-4567, use "15551234567"
  const businessPhoneNumber =
    process.env.WHATSAPP_BUSINESS_NUMBER || "YOUR_BUSINESS_PHONE_NUMBER";

  const clickToChatUrl = `https://wa.me/${businessPhoneNumber}`;
  const clickToChatWithMessage = `https://wa.me/${businessPhoneNumber}?text=Hello!%20I%27d%20like%20to%20get%20started.`;

  const stats = getUserStats();

  return NextResponse.json({
    clickToChatUrls: {
      simple: clickToChatUrl,
      withMessage: clickToChatWithMessage,
      instructions: [
        "1. Replace YOUR_BUSINESS_PHONE_NUMBER in .env.local with your actual WhatsApp Business phone number",
        "2. Format: country code + phone number (no + or spaces)",
        "3. Example: for +1-555-123-4567, use '15551234567'",
        "4. Add to .env.local: WHATSAPP_BUSINESS_NUMBER=15551234567",
      ],
    },
    userStats: stats,
    testInstructions: {
      step1: "Click on one of the URLs above",
      step2: "It will open WhatsApp with your business number",
      step3: "Send any message to trigger the welcome flow",
      step4: "Follow the conversation to test the name collection",
    },
  });
}
