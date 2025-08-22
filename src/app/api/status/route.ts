import { NextResponse } from "next/server";

interface WebhookStats {
  totalRequests: number;
  lastRequest: string | null;
  uptime: string;
}

// In a production environment, you'd want to use a database or external storage
// This is just for demonstration purposes
const stats: WebhookStats = {
  totalRequests: 0,
  lastRequest: null,
  uptime: new Date().toISOString(),
};

export async function GET() {
  const uptime = new Date().getTime() - new Date(stats.uptime).getTime();
  const uptimeFormatted = formatUptime(uptime);

  return NextResponse.json({
    ...stats,
    uptime: uptimeFormatted,
    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      verifyTokenConfigured: !!process.env.WHATSAPP_VERIFY_TOKEN,
      webhookSecretConfigured: !!process.env.WHATSAPP_WEBHOOK_SECRET,
    },
  });
}

export async function POST() {
  // Update stats (in production, this would be done in the webhook handler)
  stats.totalRequests += 1;
  stats.lastRequest = new Date().toISOString();

  return NextResponse.json({ success: true, stats });
}

function formatUptime(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days}d ${hours % 24}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}
