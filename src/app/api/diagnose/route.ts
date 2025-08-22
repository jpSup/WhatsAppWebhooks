import { NextResponse } from "next/server";

export async function GET() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken) {
    return NextResponse.json(
      { error: "Access token not configured" },
      { status: 400 }
    );
  }

  try {
    const results: any = {
      phoneNumberId,
      tests: {},
    };

    // Test 1: Check token permissions
    try {
      const debugResponse = await fetch(
        `https://graph.facebook.com/v18.0/debug_token?input_token=${accessToken}&access_token=${accessToken}`
      );
      if (debugResponse.ok) {
        const debugData = await debugResponse.json();
        results.tests.tokenDebug = {
          success: true,
          data: debugData.data,
        };
      } else {
        results.tests.tokenDebug = {
          success: false,
          error: await debugResponse.text(),
        };
      }
    } catch (e) {
      results.tests.tokenDebug = {
        success: false,
        error: e instanceof Error ? e.message : "Unknown error",
      };
    }

    // Test 2: Check if we can access the phone number
    if (phoneNumberId) {
      try {
        const phoneResponse = await fetch(
          `https://graph.facebook.com/v18.0/${phoneNumberId}?access_token=${accessToken}`
        );
        if (phoneResponse.ok) {
          const phoneData = await phoneResponse.json();
          results.tests.phoneNumberAccess = {
            success: true,
            data: phoneData,
          };
        } else {
          const errorText = await phoneResponse.text();
          results.tests.phoneNumberAccess = {
            success: false,
            error: errorText,
            status: phoneResponse.status,
          };
        }
      } catch (e) {
        results.tests.phoneNumberAccess = {
          success: false,
          error: e instanceof Error ? e.message : "Unknown error",
        };
      }

      // Test 3: Check phone number fields
      try {
        const fieldsResponse = await fetch(
          `https://graph.facebook.com/v18.0/${phoneNumberId}?fields=id,verified_name,display_phone_number,quality_rating&access_token=${accessToken}`
        );
        if (fieldsResponse.ok) {
          const fieldsData = await fieldsResponse.json();
          results.tests.phoneNumberFields = {
            success: true,
            data: fieldsData,
          };
        } else {
          results.tests.phoneNumberFields = {
            success: false,
            error: await fieldsResponse.text(),
          };
        }
      } catch (e) {
        results.tests.phoneNumberFields = {
          success: false,
          error: e instanceof Error ? e.message : "Unknown error",
        };
      }
    }

    // Test 4: Get business account info
    try {
      const meResponse = await fetch(
        `https://graph.facebook.com/v18.0/me?access_token=${accessToken}`
      );
      if (meResponse.ok) {
        const meData = await meResponse.json();
        results.tests.businessAccount = {
          success: true,
          data: meData,
        };
      } else {
        results.tests.businessAccount = {
          success: false,
          error: await meResponse.text(),
        };
      }
    } catch (e) {
      results.tests.businessAccount = {
        success: false,
        error: e instanceof Error ? e.message : "Unknown error",
      };
    }

    return NextResponse.json({
      success: true,
      results,
      diagnosis: {
        message: "Check the test results above to identify permission issues",
        commonSolutions: [
          "1. Ensure your app has whatsapp_business_messaging permission",
          "2. Verify the phone number is properly linked to your app",
          "3. Check if you need to add test users to your app",
          "4. Ensure your access token has the correct scopes",
        ],
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to run diagnostics",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
