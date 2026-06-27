import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { createAttachmentSchema } from "@/lib/validations/attachment";
import {
  createAttachment,
  deleteAttachment,
  getAttachment,
  listAttachmentsForTransaction,
} from "@/lib/services/attachments";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const transactionId = searchParams.get("transactionId");
    const id = searchParams.get("id");

    if (id) {
      const attachment = await getAttachment(userId, id);
      return jsonOk(attachment);
    }

    if (!transactionId) {
      return jsonError("transactionId is required", 422);
    }

    const attachments = await listAttachmentsForTransaction(userId, transactionId);
    return jsonOk(attachments);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = createAttachmentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const attachment = await createAttachment(userId, parsed.data);
    return jsonOk(attachment, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return jsonError("Attachment id is required", 422);

    await deleteAttachment(userId, id);
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
