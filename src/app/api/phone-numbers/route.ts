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
    // Get business account ID from the token debug info
    const debugResponse = await fetch(
      `https://graph.facebook.com/v18.0/debug_token?input_token=${accessToken}&access_token=${accessToken}`
    );

    if (!debugResponse.ok) {
      return NextResponse.json(
        { error: "Failed to debug token" },
        { status: 400 }
      );
    }

    const debugData = await debugResponse.json();
    const granularScopes = debugData.data.granular_scopes || [];

    // Find WhatsApp Business Account IDs from granular scopes
    const whabaIds = granularScopes
      .filter((scope: any) => scope.scope === "whatsapp_business_messaging")
      .flatMap((scope: any) => scope.target_ids || []);

    console.log("WhatsApp Business Account IDs found:", whabaIds);

    const results: any = {
      businessAccounts: [],
      phoneNumbers: [],
    };

    // For each WHABA ID, get the phone numbers
    for (const whabaId of whabaIds) {
      try {
        // Get business account info
        const whabaResponse = await fetch(
          `https://graph.facebook.com/v18.0/${whabaId}?fields=id,name,business_verification_status,currency&access_token=${accessToken}`
        );

        if (whabaResponse.ok) {
          const whabaData = await whabaResponse.json();
          results.businessAccounts.push(whabaData);
        }

        // Get phone numbers for this business account
        const phoneResponse = await fetch(
          `https://graph.facebook.com/v18.0/${whabaId}/phone_numbers?access_token=${accessToken}`
        );

        if (phoneResponse.ok) {
          const phoneData = await phoneResponse.json();

          // Get detailed info for each phone number
          for (const phone of phoneData.data || []) {
            try {
              const detailResponse = await fetch(
                `https://graph.facebook.com/v18.0/${phone.id}?fields=id,verified_name,display_phone_number,quality_rating,status&access_token=${accessToken}`
              );

              if (detailResponse.ok) {
                const details = await detailResponse.json();
                results.phoneNumbers.push({
                  ...phone,
                  ...details,
                  whaba_id: whabaId,
                });
              } else {
                results.phoneNumbers.push({
                  ...phone,
                  whaba_id: whabaId,
                  error: "Could not fetch details",
                });
              }
            } catch (e) {
              results.phoneNumbers.push({
                ...phone,
                whaba_id: whabaId,
                error: e instanceof Error ? e.message : "Unknown error",
              });
            }
          }
        }
      } catch (e) {
        console.error(`Error processing WHABA ${whabaId}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      currentPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      foundBusinessAccounts: results.businessAccounts.length,
      foundPhoneNumbers: results.phoneNumbers.length,
      businessAccounts: results.businessAccounts,
      phoneNumbers: results.phoneNumbers,
      instructions: {
        message:
          "Copy the correct 'id' from phoneNumbers array below and update your .env.local file",
        steps: [
          "1. Find your phone number in the 'phoneNumbers' array below",
          "2. Copy the 'id' field (not display_phone_number)",
          "3. Update WHATSAPP_PHONE_NUMBER_ID in your .env.local file",
          "4. Restart your dev server",
        ],
      },
    });
  } catch (error) {
    console.error("Error fetching phone numbers:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch phone numbers",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
