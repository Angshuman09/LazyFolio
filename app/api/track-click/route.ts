import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/redis";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { profileId, label } = body ?? {};

    if (typeof profileId !== "string" || typeof label !== "string") {
      return NextResponse.json({ error: "Bad request" }, { status: 400 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip");

    if (ip) {
      const { allowed } = await checkRateLimit(`lf:rl:click:${ip}:${profileId}`, 60, 60);
      if (!allowed) {
        return NextResponse.json({ ok: true, rateLimited: true });
      }
    }

    const rawUrl = process.env.INSIGHTS_SERVICE_URL?.replace(/\/+$/, "");
    if (!rawUrl) {
      return NextResponse.json({ ok: true });
    }

    const endpoint = rawUrl.endsWith("/api/v1")
    ? `${rawUrl}/track`
    : `${rawUrl}/api/v1/track`;

    const country =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry");
    const userAgent = req.headers.get("user-agent");
    const serviceSecret = process.env.INSIGHTS_SERVICE_SECRET?.trim();

    await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(serviceSecret ? { "x-service-secret": serviceSecret } : {}),
        ...(ip ? { "x-real-ip": ip } : {}),
        ...(userAgent ? { "user-agent": userAgent } : {}),
        ...(country ? { "x-vercel-ip-country": country } : {}),
      },
      body: JSON.stringify({
        profileId,
        eventType: "click",
        label,
      }),
    });

    return NextResponse.json({ ok: true });
  } catch(err) {
    console.error("failed to forward link click:", err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
