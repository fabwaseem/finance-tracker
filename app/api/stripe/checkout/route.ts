import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";

export async function POST() {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return jsonError("Stripe is not configured. Set STRIPE_SECRET_KEY.", 503);
    }
    return jsonOk({
      url: "/dashboard/settings",
      message: "Premium checkout stub — integrate Stripe Checkout Session here.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
