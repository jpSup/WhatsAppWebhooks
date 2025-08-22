import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "OK",
    message: "WhatsApp Webhook Server is running",
    timestamp: new Date().toISOString(),
    endpoints: {
      webhook: "/api/webhook",
      health: "/api/health",
      status: "/api/status",
    },
  });
}
