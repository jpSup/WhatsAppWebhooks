import { NextResponse } from "next/server";

export async function GET() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!accessToken) {
    return NextResponse.json(
      { error: "Access token not configured" },
      { status: 400 }
    );
  }

  try {
    // Get WhatsApp Business Account info
    const response = await fetch(
      `https://graph.facebook.com/v18.0/me?fields=id,name&access_token=${accessToken}`
    );

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();

    // Try multiple methods to get phone numbers
    const phoneNumbersResponse = await fetch(
      `https://graph.facebook.com/v18.0/${data.id}/phone_numbers?access_token=${accessToken}`
    );

    let phoneNumbers = [];
    if (phoneNumbersResponse.ok) {
      const phoneData = await phoneNumbersResponse.json();
      phoneNumbers = phoneData.data || [];
    }

    // Alternative: Try to get phone numbers from the app directly
    // Extract App ID from access token (first part before the pipe)
    const appId = accessToken.split("|")[0];
    let alternativePhoneNumbers = [];

    if (appId) {
      try {
        const altResponse = await fetch(
          `https://graph.facebook.com/v18.0/${appId}/subscribed_apps?access_token=${accessToken}`
        );
        if (altResponse.ok) {
          const altData = await altResponse.json();
          alternativePhoneNumbers = altData.data || [];
        }
      } catch (e) {
        // Ignore errors for alternative method
      }
    }

    // Try to get debug token info
    let tokenInfo = null;
    try {
      const debugResponse = await fetch(
        `https://graph.facebook.com/v18.0/debug_token?input_token=${accessToken}&access_token=${accessToken}`
      );
      if (debugResponse.ok) {
        const debugData = await debugResponse.json();
        tokenInfo = debugData.data;
      }
    } catch (e) {
      // Ignore debug errors
    }

    return NextResponse.json({
      success: true,
      businessAccount: data,
      phoneNumbers,
      alternativePhoneNumbers,
      tokenInfo,
      troubleshooting: {
        issue: "No phone numbers found",
        possibleReasons: [
          "1. You're using a test/development app",
          "2. Phone number not yet added to WhatsApp Business API",
          "3. Phone number is in a different business account",
          "4. Access token doesn't have correct permissions",
        ],
        solutions: [
          "Check your Meta Developer Console > WhatsApp > API Setup",
          "Look for 'From phone number ID' in the API Setup section",
          "The Phone Number ID is usually displayed there",
          "For testing, you can use the test number provided by Meta",
        ],
        nextSteps: [
          "1. Go to developers.facebook.com",
          "2. Select your app > WhatsApp > API Setup",
          "3. Look for 'From phone number ID' field",
          "4. Copy that ID to your .env.local file",
        ],
      },
      instructions: {
        message: "Check the Meta Developer Console for your Phone Number ID",
        envExample: "WHATSAPP_PHONE_NUMBER_ID=123456789012345",
        testingNote:
          "For development, Meta provides test phone numbers you can use",
      },
    });
  } catch (error) {
    console.error("Error fetching WhatsApp info:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch WhatsApp info",
        details: error instanceof Error ? error.message : "Unknown error",
        troubleshooting: {
          commonFixes: [
            "1. Verify your access token is correct",
            "2. Check token permissions in Meta Developer Console",
            "3. Ensure WhatsApp Business API is properly set up",
            "4. Try regenerating your access token",
          ],
        },
      },
      { status: 500 }
    );
  }
}
