import { prisma } from "@/lib/prisma";
import { SubscriptionStatus } from "@/db/enums";
import {
  getArticlePlanFromProductId,
  getArticlePlanLabel,
  getDodoClient,
  getDodoConfig,
} from "@/lib/dodopayments";
import { ArticlePlan } from "./types/payment";

export type PaymentVerificationOutcome =
  | "succeeded"
  | "failed"
  | "cancelled"
  | "pending"
  | "verification_error";

export interface PaymentVerificationResult {
  outcome: PaymentVerificationOutcome;
  /** True only when Dodo explicitly confirmed no charge completed. */
  chargeConfirmedAbsent: boolean;
  errorCode?: string | null;
  errorMessage?: string | null;
  paymentId?: string | null;
  subscriptionId?: string | null;
  subscription: Awaited<ReturnType<typeof prisma.subscription.findUnique>> | null;
  isActive: boolean;
  plan: ArticlePlan | null;
  planLabel: string | null;
}

const PENDING_INTENT_STATUSES = new Set([
  "processing",
  "requires_customer_action",
  "requires_merchant_action",
  "requires_confirmation",
  "requires_capture",
  "partially_captured",
  "partially_captured_and_capturable",
]);

function isMockDodoConfig() {
  const { apiKey } = getDodoConfig();
  return !apiKey || apiKey === "mock" || apiKey.startsWith("your-");
}

function getFallbackPeriodEnd(plan: ArticlePlan | null, start: Date): Date | null {
  if (plan === "monthly") {
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    return end;
  }
  if (plan === "yearly") {
    const end = new Date(start);
    end.setFullYear(end.getFullYear() + 1);
    return end;
  }
  return null;
}

function isResourceOwnedByUser(params: {
  userId: string;
  userEmail?: string | null;
  emailVerified?: boolean;
  existingCustomerId?: string | null;
  metadata?: Record<string, unknown> | null;
  customerId?: string | null;
  customerEmail?: string | null;
}): boolean {
  const {
    userId,
    userEmail,
    emailVerified,
    existingCustomerId,
    metadata,
    customerId,
    customerEmail,
  } = params;

  if (typeof metadata?.userId === "string" && metadata.userId.length > 0) {
    return metadata.userId === userId;
  }

  if (existingCustomerId && customerId && existingCustomerId === customerId) {
    return true;
  }

  if (userEmail && customerEmail) {
    const emailsMatch =
      userEmail.trim().toLowerCase() === customerEmail.trim().toLowerCase();
    if (emailsMatch && (emailVerified || process.env.NODE_ENV !== "production")) {
      return true;
    }
  }

  return false;
}

function buildVerificationResponse(
  outcome: PaymentVerificationOutcome,
  chargeConfirmedAbsent: boolean,
  subscription: Awaited<ReturnType<typeof prisma.subscription.findUnique>> | null,
  extra?: {
    errorCode?: string | null;
    errorMessage?: string | null;
    paymentId?: string | null;
    subscriptionId?: string | null;
  },
): PaymentVerificationResult {
  const isActive = isSubscriptionActive(subscription);
  const plan = getArticlePlanFromProductId(subscription?.productId);
  return {
    outcome,
    chargeConfirmedAbsent,
    errorCode: extra?.errorCode ?? null,
    errorMessage: extra?.errorMessage ?? null,
    paymentId: extra?.paymentId ?? null,
    subscriptionId: extra?.subscriptionId ?? null,
    subscription,
    isActive,
    plan,
    planLabel: getArticlePlanLabel(plan),
  };
}

/**
 * Verifies a specific checkout return against Dodo Payments' API server-side.
 * Never trusts redirect query parameters like `?status=succeeded` alone.
 */
export async function verifyCheckoutReturn(params: {
  userId: string;
  userEmail?: string | null;
  emailVerified?: boolean;
  paymentId?: string | null;
  subscriptionId?: string | null;
  sessionId?: string | null;
  mock?: boolean;
}): Promise<PaymentVerificationResult> {
  const { userId, userEmail, emailVerified, mock } = params;
  let paymentId = params.paymentId?.trim() || null;
  let subscriptionId = params.subscriptionId?.trim() || null;
  const sessionId = params.sessionId?.trim() || null;

  const existing = await prisma.subscription.findUnique({ where: { userId } });

  // Non-production mock checkout: trust only the server-written DB record.
  if (mock && process.env.NODE_ENV !== "production" && isMockDodoConfig()) {
    if (isSubscriptionActive(existing)) {
      return buildVerificationResponse("succeeded", false, existing, {
        paymentId,
        subscriptionId: subscriptionId || existing?.dodoSubscriptionId || null,
      });
    }
    return buildVerificationResponse("failed", true, existing, {
      paymentId,
      subscriptionId,
    });
  }

  if (isMockDodoConfig()) {
    return buildVerificationResponse("verification_error", false, existing, {
      paymentId,
      subscriptionId,
    });
  }

  if (!paymentId && !subscriptionId && !sessionId) {
    return buildVerificationResponse("verification_error", false, existing);
  }

  try {
    const client = getDodoClient();

    // 1. If a checkout session ID was provided, resolve payment_id / payment_status first.
    let sessionPaymentStatus: string | null = null;
    if (sessionId) {
      const session = await client.checkoutSessions.retrieve(sessionId);
      if (session.payment_id && !paymentId) {
        paymentId = session.payment_id;
      }
      sessionPaymentStatus = session.payment_status ?? null;

      // Ownership check on session email when we don't yet have a payment/subscription ID
      if (!paymentId && !subscriptionId && session.customer_email) {
        const ownsSession = isResourceOwnedByUser({
          userId,
          userEmail,
          emailVerified,
          existingCustomerId: existing?.dodoCustomerId,
          customerEmail: session.customer_email,
        });
        if (!ownsSession) {
          console.warn("[verifyCheckoutReturn] Session email mismatch", { userId, sessionId });
          return buildVerificationResponse("verification_error", false, existing);
        }
      }
    }

    // 2. Fetch concrete payment and/or subscription objects from Dodo.
    const payment = paymentId
      ? await client.payments.retrieve(paymentId)
      : null;

    if (!subscriptionId && payment?.subscription_id) {
      subscriptionId = payment.subscription_id;
    } else if (!subscriptionId && payment?.subscription_ids?.length) {
      subscriptionId = payment.subscription_ids[0] ?? null;
    }

    const dodoSub = subscriptionId
      ? await client.subscriptions.retrieve(subscriptionId)
      : null;

    if (!payment && !dodoSub) {
      if (sessionPaymentStatus === "failed") {
        return buildVerificationResponse("failed", true, existing);
      }
      if (
        sessionPaymentStatus === "cancelled" ||
        sessionPaymentStatus === "requires_payment_method"
      ) {
        return buildVerificationResponse("cancelled", true, existing);
      }
      if (sessionPaymentStatus && PENDING_INTENT_STATUSES.has(sessionPaymentStatus)) {
        return buildVerificationResponse("pending", false, existing);
      }
      return buildVerificationResponse("verification_error", false, existing);
    }

    // 3. Verify ownership before trusting any status or mutating our DB.
    if (payment) {
      const ownsPayment = isResourceOwnedByUser({
        userId,
        userEmail,
        emailVerified,
        existingCustomerId: existing?.dodoCustomerId,
        metadata: (payment.metadata ?? null) as Record<string, unknown> | null,
        customerId: payment.customer?.customer_id ?? null,
        customerEmail: payment.customer?.email ?? null,
      });
      if (!ownsPayment) {
        console.warn("[verifyCheckoutReturn] Payment ownership mismatch", { userId, paymentId });
        return buildVerificationResponse("verification_error", false, existing);
      }
    }

    if (dodoSub) {
      const ownsSub = isResourceOwnedByUser({
        userId,
        userEmail,
        emailVerified,
        existingCustomerId: existing?.dodoCustomerId,
        metadata: (dodoSub.metadata ?? null) as Record<string, unknown> | null,
        customerId: dodoSub.customer?.customer_id ?? null,
        customerEmail: dodoSub.customer?.email ?? null,
      });
      if (!ownsSub) {
        console.warn("[verifyCheckoutReturn] Subscription ownership mismatch", {
          userId,
          subscriptionId,
        });
        return buildVerificationResponse("verification_error", false, existing);
      }
    }

    const paymentStatus = payment?.status ?? sessionPaymentStatus ?? null;
    const subStatus = dodoSub?.status ?? null;
    const paymentRefundedOrDisputed =
      payment?.refund_status === "full" ||
      payment?.refund_status === "partial" ||
      payment?.disputes?.some(
        (d) =>
          d.dispute_status === "dispute_lost" ||
          d.dispute_status === "dispute_accepted",
      ) === true;

    // 4. Evaluate terminal failure/cancel states on the specific payment attempt first.
    if (paymentStatus === "failed") {
      return buildVerificationResponse("failed", true, existing, {
        errorCode: payment?.error_code ?? null,
        errorMessage: payment?.error_message ?? null,
        paymentId,
        subscriptionId,
      });
    }

    if (paymentStatus === "cancelled" || paymentStatus === "requires_payment_method") {
      return buildVerificationResponse("cancelled", true, existing, {
        paymentId,
        subscriptionId,
      });
    }

    if (paymentStatus && PENDING_INTENT_STATUSES.has(paymentStatus)) {
      return buildVerificationResponse("pending", false, existing, {
        paymentId,
        subscriptionId,
      });
    }

    // 5. Handle refund/dispute on a succeeded payment.
    if (paymentRefundedOrDisputed) {
      return buildVerificationResponse("failed", false, existing, {
        paymentId,
        subscriptionId,
      });
    }

    // 6. Verified active subscription.
    if (dodoSub && subStatus === "active") {
      const productId = dodoSub.product_id || null;
      const periodEnd = dodoSub.next_billing_date
        ? new Date(dodoSub.next_billing_date)
        : null;
      const periodStart = dodoSub.previous_billing_date
        ? new Date(dodoSub.previous_billing_date)
        : dodoSub.created_at
          ? new Date(dodoSub.created_at)
          : new Date();

      const updated = await prisma.subscription.upsert({
        where: { userId },
        create: {
          userId,
          dodoSubscriptionId: dodoSub.subscription_id,
          dodoCustomerId: dodoSub.customer?.customer_id ?? null,
          status: SubscriptionStatus.ACTIVE,
          productId,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: dodoSub.cancel_at_next_billing_date ?? false,
        },
        update: {
          dodoSubscriptionId: dodoSub.subscription_id,
          dodoCustomerId: dodoSub.customer?.customer_id ?? undefined,
          status: SubscriptionStatus.ACTIVE,
          productId: productId ?? undefined,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: dodoSub.cancel_at_next_billing_date ?? false,
        },
      });

      return buildVerificationResponse("succeeded", false, updated, {
        paymentId,
        subscriptionId: dodoSub.subscription_id,
      });
    }

    // 7. Verified succeeded one-time payment (or subscription payment while sub object catches up).
    if (payment && paymentStatus === "succeeded") {
      const metaPlan =
        typeof payment.metadata?.plan === "string"
          ? (payment.metadata.plan as ArticlePlan)
          : null;
      const productId =
        payment.product_cart?.[0]?.product_id ||
        (typeof payment.metadata?.productId === "string"
          ? payment.metadata.productId
          : null);
      const plan = metaPlan || getArticlePlanFromProductId(productId) || "lifetime";
      const periodStart = payment.created_at
        ? new Date(payment.created_at)
        : new Date();
      const periodEnd = getFallbackPeriodEnd(plan, periodStart);

      const updated = await prisma.subscription.upsert({
        where: { userId },
        create: {
          userId,
          dodoSubscriptionId: subscriptionId,
          dodoCustomerId: payment.customer?.customer_id ?? null,
          status: SubscriptionStatus.ACTIVE,
          productId,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
        },
        update: {
          dodoSubscriptionId: subscriptionId ?? undefined,
          dodoCustomerId: payment.customer?.customer_id ?? undefined,
          status: SubscriptionStatus.ACTIVE,
          productId: productId ?? undefined,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
        },
      });

      return buildVerificationResponse("succeeded", false, updated, {
        paymentId,
        subscriptionId,
      });
    }

    // 8. Subscription-only status fallback (when payment object wasn't returned).
    if (subStatus === "failed") {
      return buildVerificationResponse("failed", true, existing, {
        paymentId,
        subscriptionId,
      });
    }
    if (subStatus === "cancelled" || subStatus === "expired") {
      return buildVerificationResponse("cancelled", true, existing, {
        paymentId,
        subscriptionId,
      });
    }
    if (
      subStatus === "pending" ||
      subStatus === "on_hold" ||
      subStatus === "past_due" ||
      subStatus === "paused"
    ) {
      return buildVerificationResponse("pending", false, existing, {
        paymentId,
        subscriptionId,
      });
    }

    return buildVerificationResponse("verification_error", false, existing, {
      paymentId,
      subscriptionId,
    });
  } catch (err) {
    console.error("[verifyCheckoutReturn] Verification failed:", err);
    return buildVerificationResponse("verification_error", false, existing, {
      paymentId,
      subscriptionId,
    });
  }
}

export function isSubscriptionActive(
  subscription:
    | { status?: string | null; currentPeriodEnd?: Date | string | null }
    | null
    | undefined,
): boolean {
  if (!subscription || subscription.status !== "ACTIVE") return false;

  return (
    !subscription.currentPeriodEnd ||
    new Date(subscription.currentPeriodEnd) > new Date()
  );
}

/**
 * Reconciles subscription status directly with Dodo Payments API.
 * Useful if webhooks lag or when testing in test mode (e.g. localhost where webhooks can't reach).
 */
export async function syncSubscriptionWithDodo(
  userId: string,
  userEmail?: string | null,
) {
  if (!userEmail) return null;

  try {
    const { apiKey } = getDodoConfig();
    if (!apiKey || apiKey === "mock" || apiKey.startsWith("your-")) return null;

    const client = getDodoClient();
    const customers = await client.customers.list({
      email: userEmail,
      page_size: 5,
    });

    const existing = await prisma.subscription.findUnique({ where: { userId } });
    let customerList = customers.items || [];

    // If no customer matched by email, try retrieving by dodoCustomerId if present
    if (!customerList.length && existing?.dodoCustomerId) {
      try {
        const cust = await client.customers.retrieve(existing.dodoCustomerId);
        if (cust) customerList = [cust];
      } catch {}
    }

    if (!customerList.length) {
      // Do not prematurely inactivate an active subscription whose period has not expired yet
      if (existing && isSubscriptionActive(existing)) {
        return existing;
      }
      await prisma.subscription.updateMany({
        where: { userId },
        data: { status: SubscriptionStatus.INACTIVE },
      });
      return await prisma.subscription.findUnique({ where: { userId } });
    }

    // Collect all succeeded refunds for this customer to detect refunded charges
    const refundedPaymentIds = new Set<string>();
    for (const customer of customerList) {
      const customerId = customer.customer_id;
      if (!customerId) continue;

      try {
        const refundsList = await client.refunds.list({
          customer_id: customerId,
          status: "succeeded",
          page_size: 20,
        });
        for (const ref of refundsList.items || []) {
          if (ref.payment_id) refundedPaymentIds.add(ref.payment_id);
        }
      } catch (err) {
        console.warn("Failed to check Dodo refunds for customer:", err);
      }
    }

    for (const customer of customerList) {
      const customerId = customer.customer_id;
      if (!customerId) continue;

      try {
        // Fetch subscriptions & payments for customer
        const [subs, payments] = await Promise.all([
          client.subscriptions.list({
            customer_id: customerId,
            page_size: 10,
          }),
          client.payments.list({
            customer_id: customerId,
            page_size: 20,
          }),
        ]);

        const activeSubs = (subs.items || []).filter(
          (s) => s.status === "active",
        );
        const paymentItems = payments.items || [];

        // 1. Check subscriptions
        for (const activeSub of activeSubs) {
          const subPayments = paymentItems.filter(
            (p) =>
              p.subscription_id === activeSub.subscription_id ||
              p.subscription_ids?.includes(activeSub.subscription_id),
          );

          // If all payments for this subscription were refunded, the subscription is not active
          const hasRefundedAllPayments =
            subPayments.length > 0 &&
            subPayments.every(
              (p) =>
                p.refund_status === "full" ||
                p.refund_status === "partial" ||
                refundedPaymentIds.has(p.payment_id),
            );

          if (hasRefundedAllPayments) {
            continue;
          }

          const productId =
            activeSub.product_id || activeSub.subscription_id || null;
          const periodEnd = activeSub.next_billing_date
            ? new Date(activeSub.next_billing_date)
            : null;
          const periodStart = activeSub.created_at
            ? new Date(activeSub.created_at)
            : new Date();

          return await prisma.subscription.upsert({
            where: { userId },
            create: {
              userId,
              dodoSubscriptionId: activeSub.subscription_id,
              dodoCustomerId: customerId,
              status: SubscriptionStatus.ACTIVE,
              productId,
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              cancelAtPeriodEnd: activeSub.cancel_at_next_billing_date ?? false,
            },
            update: {
              dodoSubscriptionId: activeSub.subscription_id,
              dodoCustomerId: customerId,
              status: SubscriptionStatus.ACTIVE,
              productId: productId ?? undefined,
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              cancelAtPeriodEnd: activeSub.cancel_at_next_billing_date ?? false,
            },
          });
        }

        // 2. Check successful one-off payments (e.g. lifetime plan)
        const validPayment = paymentItems.find((p) => {
          if (p.status !== "succeeded") return false;
          if (p.refund_status === "full" || p.refund_status === "partial") return false;
          if (refundedPaymentIds.has(p.payment_id)) return false;
          if (
            p.dispute_status === "dispute_lost" ||
            p.dispute_status === "dispute_accepted"
          )
            return false;
          return true;
        });

        if (validPayment) {
          const metaPlan = typeof validPayment.metadata?.plan === "string"
            ? (validPayment.metadata.plan as ArticlePlan)
            : null;
          const productId = typeof validPayment.metadata?.productId === "string"
            ? validPayment.metadata.productId
            : null;
          const plan = metaPlan || getArticlePlanFromProductId(productId) || "lifetime";

          const periodStart = validPayment.created_at
            ? new Date(validPayment.created_at)
            : new Date();
          let periodEnd: Date | null = null;
          if (plan === "monthly") {
            periodEnd = new Date(periodStart);
            periodEnd.setMonth(periodEnd.getMonth() + 1);
          } else if (plan === "yearly") {
            periodEnd = new Date(periodStart);
            periodEnd.setFullYear(periodEnd.getFullYear() + 1);
          } else if (plan === "lifetime") {
            periodEnd = null;
          }

          if (!periodEnd || periodEnd > new Date()) {
            return await prisma.subscription.upsert({
              where: { userId },
              create: {
                userId,
                dodoCustomerId: customerId,
                status: SubscriptionStatus.ACTIVE,
                productId,
                currentPeriodStart: periodStart,
                currentPeriodEnd: periodEnd,
                cancelAtPeriodEnd: false,
              },
              update: {
                dodoCustomerId: customerId,
                status: SubscriptionStatus.ACTIVE,
                productId: productId ?? undefined,
                currentPeriodStart: periodStart,
                currentPeriodEnd: periodEnd,
              },
            });
          }
        }
      } catch (err) {
        console.warn("Failed to check Dodo subscriptions/payments for customer:", err);
      }
    }

    // No active subscription or valid payment found: deactivate local subscription
    await prisma.subscription.updateMany({
      where: { userId },
      data: {
        status: SubscriptionStatus.INACTIVE,
      },
    });
    return await prisma.subscription.findUnique({
      where: { userId },
    });
  } catch (err) {
    console.warn("Dodo subscription sync failed:", err);
  }

  return null;
}
