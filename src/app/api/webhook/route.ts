import { NextRequest, NextResponse } from "next/server";
import {
  verifyWebhookSignature,
  logWebhookData,
  createWebhookResponse,
} from "../../../utils/webhook-helpers";
import {
  WhatsAppWebhookPayload,
  WhatsAppMessage,
  WhatsAppContact,
} from "../../../types/whatsapp";
import {
  sendWelcomeMessage,
  sendPersonalizedGreeting,
  sendWhatsAppMessage,
} from "../../../utils/whatsapp-api";
import {
  getUserState,
  createUserState,
  setAwaitingName,
  setUserName,
  updateUserState,
} from "../../../utils/user-state";
import { generateWhatsAppAIResponse } from "../../../utils/whatsapp-ai";

// WhatsApp webhook verification token (set in environment variables)
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const WEBHOOK_SECRET = process.env.WHATSAPP_WEBHOOK_SECRET;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  // Parse the query params
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  console.log("🔍 Webhook verification attempt:", {
    mode,
    token,
    challenge,
    expectedToken: VERIFY_TOKEN,
    tokensMatch: token === VERIFY_TOKEN,
  });

  // Verify webhook setup
  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("✅ Webhook verified successfully!");
    // Return the challenge as plain text with explicit content type
    return new NextResponse(challenge, {
      status: 200,
      headers: {
        "Content-Type": "text/plain",
      },
    });
  } else {
    console.error(
      "❌ Failed validation. Make sure the validation tokens match."
    );
    console.error("Expected token:", VERIFY_TOKEN);
    console.error("Received token:", token);
    console.error("Mode:", mode);
    return new NextResponse("Forbidden", { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();

    // Skip signature verification if no secret is configured (development mode)
    if (WEBHOOK_SECRET && WEBHOOK_SECRET !== "your_webhook_secret_here") {
      const signature = request.headers.get("x-hub-signature-256");
      if (!signature) {
        logWebhookData("Missing signature but secret is configured", "error");
        return NextResponse.json(
          createWebhookResponse(false, "Unauthorized - Missing signature"),
          { status: 401 }
        );
      }

      if (!verifyWebhookSignature(body, signature, WEBHOOK_SECRET)) {
        logWebhookData("Invalid signature", "error");
        return NextResponse.json(
          createWebhookResponse(false, "Unauthorized - Invalid signature"),
          { status: 401 }
        );
      }
      logWebhookData("✅ Webhook signature verified", "info");
    } else {
      logWebhookData(
        "⚠️ Webhook signature verification skipped (development mode)",
        "warn"
      );
    }

    const data: WhatsAppWebhookPayload = JSON.parse(body);

    // Log the incoming webhook data
    logWebhookData(`📨 Webhook received: ${JSON.stringify(data, null, 2)}`);

    // Process webhook data
    if (data.object === "whatsapp_business_account") {
      data.entry?.forEach((entry) => {
        entry.changes?.forEach((change) => {
          if (change.field === "messages") {
            const messages = change.value?.messages || [];
            const contacts = change.value?.contacts || [];

            messages.forEach((message) => {
              logWebhookData(
                `📱 Message received: ${JSON.stringify({
                  from: message.from,
                  id: message.id,
                  type: message.type,
                  timestamp: message.timestamp,
                  text: message.text?.body,
                })}`
              );

              // Process the message
              processWhatsAppMessage(message, contacts);
            });
          }
        });
      });
    }

    return NextResponse.json(
      createWebhookResponse(true, "Webhook processed successfully")
    );
  } catch (error) {
    logWebhookData(`💥 Error processing webhook: ${error}`, "error");
    return NextResponse.json(
      createWebhookResponse(false, "Internal Server Error"),
      { status: 500 }
    );
  }
}

// Helper function to process WhatsApp messages
async function processWhatsAppMessage(
  message: WhatsAppMessage,
  contacts: WhatsAppContact[]
) {
  // Find the contact information
  const contact = contacts.find((c) => c.wa_id === message.from);

  // Log user details
  logWebhookData(
    `👤 User Details: ${JSON.stringify({
      phoneNumber: message.from,
      whatsappId: contact?.wa_id,
      profileName: contact?.profile?.name || "Not provided",
      messageType: message.type,
      messageId: message.id,
      timestamp: message.timestamp,
    })}`
  );

  // Get or create user state
  let userState = getUserState(message.from);
  if (!userState) {
    userState = createUserState(message.from);
  }

  // Handle different message types and conversation flow
  if (message.type === "text") {
    await handleConversationalFlow(message, userState, contact);
  } else {
    // For non-text messages, just log and update state
    logWebhookData(
      `📎 Received ${message.type} message from ${
        contact?.profile?.name || message.from
      }`
    );
    updateUserState(message.from, {});
  }
}

// Handle the conversational flow based on user state
async function handleConversationalFlow(
  message: WhatsAppMessage,
  userState: any,
  contact: WhatsAppContact | undefined
) {
  const userMessage = message.text?.body?.trim() || "";
  const phoneNumber = message.from;

  logWebhookData(
    `💬 Conversation Flow - Stage: ${userState.conversationStage}, Message: "${userMessage}"`
  );

  switch (userState.conversationStage) {
    case "new":
      // First time user - send welcome message and ask for name
      logWebhookData(`🎉 New user detected: ${phoneNumber}`);
      await sendWelcomeMessage(phoneNumber);
      setAwaitingName(phoneNumber);
      break;

    case "awaiting_name":
      // User has sent their name
      if (userMessage.length > 0) {
        logWebhookData(`📝 User provided name: "${userMessage}"`);
        setUserName(phoneNumber, userMessage);
        await sendPersonalizedGreeting(phoneNumber, userMessage);
        updateUserState(phoneNumber, { conversationStage: "ai_chat" });
      } else {
        logWebhookData(`⚠️ Empty message received while awaiting name`);
      }
      break;

    case "ai_chat":
      // AI-powered conversation
      const userName = userState.name || contact?.profile?.name || "there";
      logWebhookData(`🤖 AI conversation with ${userName}: "${userMessage}"`);

      try {
        // Generate AI response
        const aiResponse = await generateWhatsAppAIResponse(
          userMessage,
          userName,
          "ai_chat"
        );

        // Send AI response
        const result = await sendWhatsAppMessage(phoneNumber, aiResponse);
        if (result) {
          logWebhookData(`✅ AI response sent to ${userName}`);
        } else {
          logWebhookData(`❌ Failed to send AI response to ${userName}`);
        }
      } catch (error) {
        logWebhookData(`💥 AI conversation error: ${error}`);
        // Send fallback message
        await sendWhatsAppMessage(
          phoneNumber,
          "I'm having trouble processing that right now. Could you try asking again? 🤔"
        );
      }

      updateUserState(phoneNumber, {});
      break;

    case "has_name":
    case "active":
      // Legacy support - transition to AI chat
      const legacyUserName =
        userState.name || contact?.profile?.name || "there";
      logWebhookData(`🔄 Transitioning ${legacyUserName} to AI chat mode`);

      updateUserState(phoneNumber, { conversationStage: "ai_chat" });

      // Generate AI response for this message
      try {
        const aiResponse = await generateWhatsAppAIResponse(
          userMessage,
          legacyUserName,
          "ai_chat"
        );
        const result = await sendWhatsAppMessage(phoneNumber, aiResponse);
        if (result) {
          logWebhookData(`✅ AI response sent to ${legacyUserName}`);
        }
      } catch (error) {
        logWebhookData(`💥 AI conversation error: ${error}`);
        await sendWhatsAppMessage(
          phoneNumber,
          `Thanks for your message, ${legacyUserName}! I'm here to help. What can I assist you with? 😊`
        );
      }
      break;

    default:
      logWebhookData(
        `❓ Unknown conversation stage: ${userState.conversationStage}`
      );
      updateUserState(phoneNumber, {});
  }
}
