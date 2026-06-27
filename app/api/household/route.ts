import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { logAudit } from "@/lib/services/audit";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const membership = await prisma.householdMember.findFirst({
      where: { userId },
      include: { household: { include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } } } },
    });

    return jsonOk(membership);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const { action, name, inviteCode } = body as {
      action: "create" | "join";
      name?: string;
      inviteCode?: string;
    };

    if (action === "create") {
      const invite = randomBytes(4).toString("hex").toUpperCase();
      const household = await prisma.household.create({
        data: {
          name: name ?? "My Household",
          inviteCode: invite,
          members: { create: { userId, role: "OWNER" } },
        },
        include: { members: true },
      });
      await logAudit(userId, "CREATE", "Household", household.id);
      return jsonOk(household, 201);
    }

    if (action === "join" && inviteCode) {
      const household = await prisma.household.findUnique({ where: { inviteCode } });
      if (!household) return jsonError("Invalid invite code", 404);

      const member = await prisma.householdMember.create({
        data: { householdId: household.id, userId, role: "MEMBER" },
      });
      await logAudit(userId, "JOIN", "Household", household.id);
      return jsonOk(member, 201);
    }

    return jsonError("Invalid action", 422);
  } catch (error) {
    return handleApiError(error);
  }
}
