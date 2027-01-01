import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth/auth-api";
import { verifyCheckoutReturn } from "@/lib/subscription";
import { handleApiError } from "@/lib/errors/api";

export async function GET(req: NextRequest) {
  const { errorResponse, session } = await verifySession();
  if (errorResponse || !session) return errorResponse;

  const url = req.nextUrl;
  const paymentId = url.searchParams.get("payment_id");
  const subscriptionId = url.searchParams.get("subscription_id");
  const sessionId = url.searchParams.get("session_id");
  const mock = url.searchParams.get("mock") === "true";

  try {
    const result = await verifyCheckoutReturn({
      userId: session.user.id,
      userEmail: session.user.email,
      emailVerified: Boolean(session.user.emailVerified),
      paymentId,
      subscriptionId,
      sessionId,
      mock,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error, "subscription/verify");
  }
}
